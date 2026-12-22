# Manual de operación

Para quien instala, actualiza y mantiene el sistema. Todos los comandos se ejecutan en la
carpeta raíz del proyecto, donde está `docker-compose.yml`.

## Servicios

| Servicio | Contenedor | Puerto | Accesible desde |
|---|---|---|---|
| HTTPS opcional (Caddy) | `hce-https` | `HTTPS_PORT` (8443) | la red |
| Aplicación web (nginx) | `hce-frontend` | `FRONTEND_PORT` (80) | la red |
| API (Spring Boot) | `hce-backend` | `BACKEND_PORT` (8080) | solo el propio servidor |
| MySQL | `hce-mysql` | `MYSQL_PORT` (3306) | solo el propio servidor |

Los navegadores llegan a la API a través de nginx (`/api`). Los datos de MySQL están en el
volumen `hce-mysql-data`.

```bash
docker compose ps                 # estado
docker compose logs -f backend    # registro de la API
docker compose restart backend    # reiniciar un servicio
docker compose down               # detener todo (los datos se conservan)
```

> `docker compose down -v` borra el volumen y **todos los datos**. No lo use en producción.

## Respaldos

Un respaldo contiene datos de pacientes: guárdelo en un lugar con acceso restringido.

**Crear un respaldo**

```bash
docker compose run --rm backup
```

Deja un archivo `backups/hce_AAAAMMDD_HHMMSS.sql.gz` y borra los de más de
`BACKUP_RETENTION_DAYS` días (30 por defecto).

**Programarlo a diario**

- Windows: en el Programador de tareas, una tarea diaria que ejecute
  `docker compose run --rm backup` con la carpeta del proyecto como directorio de inicio.
- Linux: en `crontab -e`, por ejemplo a las 02:00:

  ```
  0 2 * * * cd /ruta/al/proyecto && docker compose run --rm backup >> backups/backup.log 2>&1
  ```

Copie además los archivos de `backups/` a otro equipo o disco: un respaldo en el mismo
servidor no protege ante un fallo de ese servidor.

**Restaurar**

Restaurar reemplaza el contenido actual de la base. Haga antes un respaldo del estado actual.

```bash
docker compose stop backend
gunzip -c backups/hce_AAAAMMDD_HHMMSS.sql.gz | docker exec -i hce-mysql sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"'
docker compose start backend
```

Compruebe después que puede iniciar sesión y que aparecen los pacientes esperados. Conviene
ensayar una restauración en un equipo de prueba al menos una vez.

## Actualizar a una versión nueva

1. Haga un respaldo (`docker compose run --rm backup`).
2. Obtenga la versión nueva del código.
3. Reconstruya e inicie: `docker compose up -d --build`.
4. Revise `docker compose logs backend`: debe aparecer `Successfully applied` o
   `Schema ... is up to date`, y después `Started BackendHceApplication`.

El backend aplica solo las migraciones de base pendientes. Si una migración falla, el backend
no arranca: no intente arreglar la base a mano; restaure el respaldo del paso 1 y avise a
quien desarrolla.

### Primera actualización desde una versión sin migraciones

Al arrancar por primera vez sobre una base que ya tenía datos, el backend:

- marca el esquema existente como versión 1 (no lo modifica);
- unifica los pacientes repetidos por cédula y las consultas repetidas, dejando copia de las
  filas eliminadas en `pacientes_duplicados_respaldo` y `consultas_duplicadas_respaldo`;
- crea la tabla `auditoria`.

Si la base viene de un respaldo anterior a mayo de 2026 y le faltan las columnas
`pacientes.tipo_identificacion`, `pacientes.anio_escolar` o `consultas.referencia_hospital`,
hay que añadirlas antes del primer arranque.

## Usuarios y contraseñas

- El único usuario inicial es el administrador de `HCE_ADMIN_USERNAME`, que el backend crea en
  el primer arranque con la contraseña de `HCE_ADMIN_PASSWORD`. Después esa variable ya no se
  usa: la contraseña se cambia desde la aplicación.
- Cada usuario cambia su contraseña desde **Cambiar contraseña** (mínimo 8 caracteres).
- El administrador crea usuarios en **Gestión de Usuarios**.
- Tras cinco intentos fallidos seguidos, el inicio de sesión de ese usuario desde esa
  dirección se bloquea 15 minutos.
- **Contraseña olvidada:** el administrador la restablece en **Usuarios**, con el botón
  **Restablecer contraseña** de esa fila. Queda registrado en la auditoría; después, el usuario
  debe cambiarla desde **Cambiar contraseña**.

### Cambiar `JWT_SECRET`

Al cambiarla y reiniciar el backend, todas las sesiones abiertas dejan de valer y los usuarios
deben iniciar sesión de nuevo. Los cambios pendientes en cada equipo no se pierden.

### Usuario de base de datos propio (recomendado)

Con `MYSQL_USER` y `MYSQL_PASSWORD` definidos en `.env`, el backend se conecta con ese usuario
en lugar de `root`.

- **Instalación nueva:** MySQL lo crea solo en el primer arranque.
- **Instalación existente:** créelo una vez a mano y luego reinicie el backend:

  ```bash
  docker exec -it hce-mysql mysql -u root -p
  ```

  ```sql
  CREATE USER 'hce_app'@'%' IDENTIFIED BY 'una-clave-propia';
  GRANT ALL PRIVILEGES ON hce_prueba2.* TO 'hce_app'@'%';
  ```

## Auditoría

El servidor registra en la tabla `auditoria` los inicios de sesión (correctos, fallidos y
bloqueados), cierres de sesión, cambios de contraseña, altas de usuarios y cada descarga o
subida de datos, con usuario, fecha y dirección IP. No guarda datos clínicos.

El administrador puede consultar los últimos 200 registros en `/api/admin/auditoria`. Para
consultas más amplias:

```bash
docker exec -it hce-mysql mysql -u root -p hce_prueba2 -e "SELECT fecha, usuario, accion, detalle, ip FROM auditoria ORDER BY fecha DESC LIMIT 100;"
```

## HTTPS

La aplicación instalable (PWA) y su funcionamiento sin conexión requieren HTTPS en cualquier
equipo que no sea el propio servidor (`localhost`).

**Con el proxy incluido (red local)**

```bash
docker compose --profile https up -d
```

Levanta Caddy en `HTTPS_PORT` (8443 por defecto) con un certificado propio para `HTTPS_HOST`.

1. En `.env`, ponga en `HTTPS_HOST` el nombre o la IP con que los equipos abrirán la app
   (por ejemplo `192.168.1.20`) y añada `https://<ese nombre>:<HTTPS_PORT>` a `ALLOWED_ORIGINS`.
2. Reinicie: `docker compose --profile https up -d`.
3. En cada equipo que use la app, instale como de confianza la raíz de Caddy. Se obtiene con:

   ```bash
   docker cp hce-https:/data/caddy/pki/authorities/local/root.crt ./caddy-raiz.crt
   ```

   Sin ese paso el navegador muestra un aviso de certificado no válido.

**Con un dominio público**

Ponga el dominio en `HTTPS_HOST`, quite la línea `tls internal` de `deploy/Caddyfile` y abra
los puertos 80 y 443 hacia el servidor: Caddy obtiene un certificado reconocido por sí solo.

En ambos casos el backend marca la cookie de sesión como `Secure` automáticamente.

## Problemas frecuentes

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| El backend se reinicia en bucle | Falta `JWT_SECRET`, tiene menos de 32 caracteres o conserva el valor de ejemplo | Revise `.env` y `docker compose logs backend` |
| `Migration ... failed` en el log | Una migración no pudo aplicarse | Restaure el último respaldo y avise a quien desarrolla |
| "Credenciales incorrectas" con la clave inicial | El administrador ya existía con otra contraseña | La clave inicial solo vale al crearlo; otro administrador puede restablecerla en **Usuarios** |
| "Demasiados intentos fallidos" | Bloqueo por intentos | Espere 15 minutos o reinicie el backend |
| El menú muestra "cambio(s) rechazado(s)" | El servidor rechazó un dato de ese equipo | Corrija el registro en ese equipo (por ejemplo la cédula) y sincronice |
| Un equipo no recibe la versión nueva de la aplicación | Caché del navegador | Cierre todas las pestañas de la aplicación y vuelva a abrirla |
| El navegador rechaza las peticiones (CORS) | La dirección usada no está en `ALLOWED_ORIGINS` | Añádala y reinicie el backend |

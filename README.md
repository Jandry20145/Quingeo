# HCE Quingeo

Historia Clínica Electrónica pediátrica que funciona sin conexión: el personal registra
pacientes y consultas en el navegador y los datos se sincronizan con el servidor cuando hay red.

| Parte | Tecnología | Carpeta |
|---|---|---|
| Aplicación web (PWA) | React 19, TypeScript, Vite, Dexie (IndexedDB) | `hce_frontend/` |
| API | Java 21, Spring Boot 3, Spring Security, Flyway | `backend-hce/` |
| Base de datos | MySQL 8 | migraciones en `backend-hce/src/main/resources/db/migration/` |
| Despliegue | Docker Compose, nginx | `docker-compose.yml` |

## Puesta en marcha

Requisito: Docker Desktop en ejecución.

1. Copie `.env.example` como `.env` y defina **sus propios valores** para
   `MYSQL_ROOT_PASSWORD`, `HCE_DEFAULT_USER_PASSWORD` y `JWT_SECRET` (mínimo 32 caracteres
   aleatorios). El sistema no arranca con los valores de ejemplo.
2. Inicie los servicios:

   ```bash
   docker compose up -d --build
   ```

   En Windows también puede usar `start.bat`.
3. Abra <http://localhost>. Los usuarios iniciales son `amora` (administrador) y `fvasquez`,
   con la contraseña de `HCE_DEFAULT_USER_PASSWORD`. Cada uno debe cambiarla desde
   **Cambiar contraseña** en el menú.

El backend crea y actualiza el esquema de la base al arrancar. Una instalación nueva empieza
sin pacientes.

La operación diaria (respaldos, restauración, actualización, HTTPS, problemas frecuentes) está
en [docs/OPERACION.md](docs/OPERACION.md).

## Cómo funciona la sincronización

- **Todo se guarda primero en el equipo** (IndexedDB). Sin conexión se puede registrar y
  editar con normalidad.
- **Subida:** los cambios pendientes se envían en orden al recuperar la conexión, cada cinco
  minutos y con el botón **Sincronizar ahora**. Cada paciente y cada consulta lleva un
  identificador propio, así que reenviar un cambio nunca lo duplica.
- **Descarga:** la primera vez se baja todo; después, solo lo modificado desde la última
  descarga. Lo que tiene cambios locales sin subir no se sobrescribe.
- **Conflictos:** si dos equipos editan lo mismo, queda la última versión que llega al servidor.
- **Estado:** el menú lateral muestra cuántos cambios faltan por subir y si el servidor
  rechazó alguno (por ejemplo, una cédula inválida), que requiere corrección manual.
- **Cierre de sesión:** si no queda nada por subir, se borran del equipo los datos de
  pacientes; si quedan cambios, se conservan hasta la próxima sincronización.

Iniciar sesión requiere conexión con el servidor.

## Desarrollo

```bash
# Backend (necesita un MySQL accesible y las variables de .env en el entorno)
cd backend-hce
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev

# Frontend
cd hce_frontend
npm ci
npm run dev
```

Para desarrollar con Vite, añada `http://localhost:5173` a `ALLOWED_ORIGINS` y cree
`hce_frontend/.env.development.local` con `VITE_API_URL=http://localhost:8080/api`.

### Pruebas y calidad

```bash
cd backend-hce && ./mvnw test        # tests de la API (usan H2 en memoria)
cd hce_frontend && npm test          # tests del navegador (Vitest)
cd hce_frontend && npx tsc -b && npm run lint
```

GitHub Actions ejecuta lo mismo en cada pull request (`.github/workflows/ci.yml`).

### Cambios en la base de datos

Cada cambio de esquema va en un archivo nuevo `V<n>__descripcion.sql` dentro de
`backend-hce/src/main/resources/db/migration/`. Las migraciones ya aplicadas no se editan.
El modelo está descrito en [docs/MAPEO_BD_ER.md](docs/MAPEO_BD_ER.md).

## Limitaciones conocidas

- **Pacientes sin cédula:** se guardan y sincronizan, pero las pantallas de consulta e
  historial los abren por cédula, así que hoy no se pueden abrir desde la lista.
- **Reporte PDF del servidor** (`/api/reportes/historia/{cedula}`): las plantillas están
  vacías y el endpoint responde con error. La aplicación genera sus reportes en el navegador.
- **Endpoints por sección** (`/api/signos-vitales`, `/api/alergias`, etc.): existen en el
  backend pero la aplicación no los usa; los datos clínicos viajan dentro de cada consulta.
- **Tipos:** quedan usos de `any` en las pantallas clínicas (avisos de ESLint).

Los documentos de etapas anteriores del proyecto están en `docs/historico/`.

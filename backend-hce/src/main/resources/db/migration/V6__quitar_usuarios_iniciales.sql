-- Quita los dos usuarios que la aplicación creaba antes al arrancar (amora y fvasquez).
--
-- Desde esta versión el único usuario inicial es el administrador definido en el entorno
-- (HCE_ADMIN_USERNAME y HCE_ADMIN_PASSWORD), que el backend crea al arrancar si no existe.
-- Las consultas y la auditoría guardan el nombre de usuario como texto, así que su historial
-- se conserva tal cual.

DELETE FROM personal WHERE usuario IN ('amora', 'fvasquez');

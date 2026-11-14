-- Sincronizacion confiable de consultas.
--
-- Que hace:
--   1. Cada consulta queda identificada por uuid_offline: el mismo identificador que genera
--      el navegador al crearla. Con el, reenviar una consulta ya no la guarda dos veces.
--      (La columna ya existia en la tabla, pero nunca se llenaba.)
--   2. Las consultas repetidas por reenvios anteriores (mismo identificador) se unifican:
--      se conserva la mas antigua y las demas se copian a consultas_duplicadas_respaldo.
--   3. last_modified pasa a ser obligatoria, para la descarga incremental.
--   4. motivo_consulta y enfermedad_actual dejan de estar limitadas a 50 caracteres.
--
-- Hacer un respaldo de la base antes de desplegar esta version.

-- 4. Textos clinicos sin el limite de 50 caracteres ---------------------------------------
ALTER TABLE consultas
    MODIFY motivo_consulta VARCHAR(500) NULL,
    MODIFY enfermedad_actual TEXT NULL;

-- 1. El identificador local viaja dentro del respaldo JSON de la consulta (campo "id").
--    Los valores previos de uuid_offline no los usaba nadie: se recalculan todos.
UPDATE consultas SET uuid_offline = NULL;
UPDATE consultas
   SET uuid_offline = JSON_UNQUOTE(JSON_EXTRACT(datos_completos_json, '$.id'))
 WHERE JSON_VALID(datos_completos_json)
   AND JSON_TYPE(JSON_EXTRACT(datos_completos_json, '$.id')) = 'STRING'
   AND CHAR_LENGTH(JSON_UNQUOTE(JSON_EXTRACT(datos_completos_json, '$.id'))) = 36;

-- 2. Unificar las consultas repetidas -----------------------------------------------------
CREATE TABLE consultas_duplicadas_respaldo AS
SELECT c.*, m.id_conservada AS id_consulta_conservada, NOW() AS fecha_fusion
FROM consultas c
JOIN (
    SELECT uuid_offline, MIN(id_consulta) AS id_conservada
    FROM consultas
    WHERE uuid_offline IS NOT NULL
    GROUP BY uuid_offline
    HAVING COUNT(*) > 1
) m ON m.uuid_offline = c.uuid_offline
WHERE c.id_consulta <> m.id_conservada;

-- Los planes y estudios de una consulta repetida son copias de los de la conservada.
DELETE t FROM planes_terapeuticos t JOIN consultas_duplicadas_respaldo r ON t.id_consulta = r.id_consulta;
DELETE t FROM estudios_laboratorios t JOIN consultas_duplicadas_respaldo r ON t.id_consulta = r.id_consulta;
UPDATE examenes_fisicos t JOIN consultas_duplicadas_respaldo r ON t.id_consulta = r.id_consulta
   SET t.id_consulta = r.id_consulta_conservada;
DELETE c FROM consultas c JOIN consultas_duplicadas_respaldo r ON c.id_consulta = r.id_consulta;

-- Las consultas sin identificador local (creadas fuera del navegador) reciben uno nuevo.
UPDATE consultas SET uuid_offline = UUID() WHERE uuid_offline IS NULL;

-- 3. Fecha de ultima modificacion -----------------------------------------------------------
UPDATE consultas SET last_modified = COALESCE(fecha_creacion, NOW()) WHERE last_modified IS NULL;
UPDATE pacientes SET last_modified = NOW() WHERE last_modified IS NULL;

ALTER TABLE consultas
    MODIFY uuid_offline VARCHAR(36) NOT NULL,
    MODIFY last_modified TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ADD UNIQUE KEY uk_consultas_uuid_offline (uuid_offline),
    ADD KEY idx_consultas_last_modified (last_modified);

ALTER TABLE pacientes
    ADD KEY idx_pacientes_last_modified (last_modified);

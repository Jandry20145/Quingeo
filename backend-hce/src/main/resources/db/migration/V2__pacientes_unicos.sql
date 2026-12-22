-- Integridad de pacientes: una sola fila por cedula y por uuid_offline.
--
-- Que hace:
--   1. La cedula pasa a ser opcional: las vacias se guardan como NULL.
--   2. Los pacientes repetidos (misma cedula) se unifican en uno solo. Se conserva el que
--      tiene mas consultas y, en caso de empate, el mas antiguo.
--   3. Antes de borrar nada, las filas repetidas se copian a pacientes_duplicados_respaldo,
--      junto con el id del paciente que las reemplaza.
--   4. Cada paciente queda con una sola historia clinica.
--   5. Se crean indices unicos en cedula, uuid_offline e historias_clinicas.id_paciente.
--
-- En MySQL los ALTER TABLE no se pueden deshacer con rollback: hacer un respaldo de la base
-- antes de desplegar esta version.

-- 1. Cedula opcional -------------------------------------------------------------------
ALTER TABLE pacientes MODIFY cedula VARCHAR(15) NULL;
UPDATE pacientes SET cedula = TRIM(cedula) WHERE cedula <> TRIM(cedula);
UPDATE pacientes SET cedula = NULL WHERE cedula = '';

-- 2 y 3. Respaldo de los pacientes repetidos y a cual se fusionan ----------------------
CREATE TABLE pacientes_duplicados_respaldo AS
SELECT p.*, r.id_paciente_conservado, NOW() AS fecha_fusion
FROM pacientes p
JOIN (
    SELECT x.id_paciente,
           FIRST_VALUE(x.id_paciente) OVER (
               PARTITION BY x.cedula
               ORDER BY x.total_consultas DESC, x.id_paciente ASC
           ) AS id_paciente_conservado
    FROM (
        SELECT p2.id_paciente,
               p2.cedula,
               (SELECT COUNT(*) FROM consultas c WHERE c.id_paciente = p2.id_paciente) AS total_consultas
        FROM pacientes p2
        WHERE p2.cedula IS NOT NULL
    ) x
) r ON r.id_paciente = p.id_paciente
WHERE r.id_paciente <> r.id_paciente_conservado;

-- Todo lo que colgaba de un repetido pasa al paciente conservado.
UPDATE consultas t JOIN pacientes_duplicados_respaldo r ON t.id_paciente = r.id_paciente
   SET t.id_paciente = r.id_paciente_conservado;
UPDATE historias_clinicas t JOIN pacientes_duplicados_respaldo r ON t.id_paciente = r.id_paciente
   SET t.id_paciente = r.id_paciente_conservado;
UPDATE pacientes_tutores t JOIN pacientes_duplicados_respaldo r ON t.id_paciente = r.id_paciente
   SET t.id_paciente = r.id_paciente_conservado;
UPDATE alergias_pacientes t JOIN pacientes_duplicados_respaldo r ON t.id_paciente = r.id_paciente
   SET t.id_paciente = r.id_paciente_conservado;
UPDATE cirugias_previas t JOIN pacientes_duplicados_respaldo r ON t.id_paciente = r.id_paciente
   SET t.id_paciente = r.id_paciente_conservado;
UPDATE hospitalizaciones_previas t JOIN pacientes_duplicados_respaldo r ON t.id_paciente = r.id_paciente
   SET t.id_paciente = r.id_paciente_conservado;

-- 4. Una sola historia clinica por paciente (se conserva la mas antigua) ---------------
CREATE TABLE tmp_historias_fusion AS
SELECT h.id_historia_clinica AS id_duplicada, m.id_conservada
FROM historias_clinicas h
JOIN (
    SELECT id_paciente, MIN(id_historia_clinica) AS id_conservada
    FROM historias_clinicas
    GROUP BY id_paciente
    HAVING COUNT(*) > 1
) m ON m.id_paciente = h.id_paciente
WHERE h.id_historia_clinica <> m.id_conservada;

UPDATE consultas t JOIN tmp_historias_fusion f ON t.id_historia_clinica = f.id_duplicada
   SET t.id_historia_clinica = f.id_conservada;
UPDATE antecedentes_inmunizaciones t JOIN tmp_historias_fusion f ON t.id_historia_clinica = f.id_duplicada
   SET t.id_historia_clinica = f.id_conservada;
UPDATE antecedentes_perinatales t JOIN tmp_historias_fusion f ON t.id_historia_clinica = f.id_duplicada
   SET t.id_historia_clinica = f.id_conservada;
UPDATE desarrollos_psicomotores t JOIN tmp_historias_fusion f ON t.id_historia_clinica = f.id_duplicada
   SET t.id_historia_clinica = f.id_conservada;
UPDATE diagnosticos_pacientes t JOIN tmp_historias_fusion f ON t.id_historia_clinica = f.id_duplicada
   SET t.id_historia_clinica = f.id_conservada;
UPDATE diagnosticos_planes_manejos t JOIN tmp_historias_fusion f ON t.id_historia_clinica = f.id_duplicada
   SET t.id_historia_clinica = f.id_conservada;

DELETE h FROM historias_clinicas h JOIN tmp_historias_fusion f ON h.id_historia_clinica = f.id_duplicada;
DROP TABLE tmp_historias_fusion;

-- Ya sin nada colgando, se quitan los pacientes repetidos (quedan en el respaldo).
DELETE p FROM pacientes p JOIN pacientes_duplicados_respaldo r ON p.id_paciente = r.id_paciente;

-- 5. Identificador offline obligatorio y unico -----------------------------------------
UPDATE pacientes SET uuid_offline = UUID() WHERE uuid_offline IS NULL OR TRIM(uuid_offline) = '';
UPDATE pacientes p
JOIN (
    SELECT uuid_offline, MIN(id_paciente) AS id_conservado
    FROM pacientes
    GROUP BY uuid_offline
    HAVING COUNT(*) > 1
) d ON d.uuid_offline = p.uuid_offline AND p.id_paciente <> d.id_conservado
SET p.uuid_offline = UUID();

ALTER TABLE pacientes
    MODIFY uuid_offline VARCHAR(36) NOT NULL,
    ADD UNIQUE KEY uk_pacientes_cedula (cedula),
    ADD UNIQUE KEY uk_pacientes_uuid_offline (uuid_offline);

ALTER TABLE historias_clinicas
    ADD UNIQUE KEY uk_historias_clinicas_paciente (id_paciente);

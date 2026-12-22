-- Tutores repetidos en un mismo paciente.
--
-- La unificación de pacientes (V2) dejó a algunos pacientes con varias relaciones a tutores
-- que son la misma persona escrita varias veces. Aquí se deja una sola relación por persona
-- en cada paciente: misma persona = mismos nombres, apellidos y teléfono (sin distinguir
-- mayúsculas ni espacios). Se conserva la relación más antigua.
--
-- Tutores con datos distintos (por ejemplo, otro nombre) NO se tocan: pueden ser personas
-- distintas y hay que revisarlos a mano.
--
-- Las relaciones quitadas se copian a pacientes_tutores_duplicados_respaldo. Las fichas de
-- tutor que quedan sin ningún paciente se conservan.

CREATE TABLE pacientes_tutores_duplicados_respaldo AS
SELECT pt.*, NOW() AS fecha_fusion
FROM pacientes_tutores pt
JOIN tutores t ON t.id_tutor = pt.id_tutor
JOIN (
    SELECT pt2.id_paciente,
           LOWER(TRIM(COALESCE(t2.primer_nombre, ''))) AS pn,
           LOWER(TRIM(COALESCE(t2.segundo_nombre, ''))) AS sn,
           LOWER(TRIM(COALESCE(t2.primer_apellido, ''))) AS pa,
           LOWER(TRIM(COALESCE(t2.segundo_apellido, ''))) AS sa,
           TRIM(COALESCE(t2.numero_contacto, '')) AS tel,
           MIN(pt2.id) AS id_conservado
    FROM pacientes_tutores pt2
    JOIN tutores t2 ON t2.id_tutor = pt2.id_tutor
    GROUP BY pt2.id_paciente, pn, sn, pa, sa, tel
    HAVING COUNT(*) > 1
) d ON d.id_paciente = pt.id_paciente
   AND d.pn = LOWER(TRIM(COALESCE(t.primer_nombre, '')))
   AND d.sn = LOWER(TRIM(COALESCE(t.segundo_nombre, '')))
   AND d.pa = LOWER(TRIM(COALESCE(t.primer_apellido, '')))
   AND d.sa = LOWER(TRIM(COALESCE(t.segundo_apellido, '')))
   AND d.tel = TRIM(COALESCE(t.numero_contacto, ''))
WHERE pt.id <> d.id_conservado;

DELETE pt FROM pacientes_tutores pt
JOIN pacientes_tutores_duplicados_respaldo r ON r.id = pt.id;

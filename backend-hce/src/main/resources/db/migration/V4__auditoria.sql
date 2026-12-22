-- Registro de auditoria en el servidor: quien hizo que y cuando.
-- No guarda datos clinicos; "detalle" contiene identificadores y conteos.

CREATE TABLE auditoria (
    id_auditoria BIGINT NOT NULL AUTO_INCREMENT,
    fecha DATETIME NOT NULL,
    usuario VARCHAR(50) NULL,
    accion VARCHAR(40) NOT NULL,
    detalle VARCHAR(255) NULL,
    ip VARCHAR(45) NULL,
    PRIMARY KEY (id_auditoria),
    KEY idx_auditoria_fecha (fecha),
    KEY idx_auditoria_usuario (usuario)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

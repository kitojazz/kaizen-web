-- Alinea los timestamps de las tablas de usuarios a UTC para coincidir con
-- la conversión ISO usada por la aplicación y con expires_at generado en JS.

UPDATE users SET created_at = UTC_TIMESTAMP(3), updated_at = UTC_TIMESTAMP(3)
WHERE created_at > UTC_TIMESTAMP(3) OR updated_at > UTC_TIMESTAMP(3);

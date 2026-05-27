-- Ejecuta esto en phpMyAdmin si ya importaste sisge_almacen.sql antes
-- Actualiza el hash de la contraseña del admin a: Admin123

USE sisge_almacen;

UPDATE usuarios
SET password_hash = '$2b$10$wv2hCD0zntyFxy12OPyIV.kfpozfv45oFMzDzR.hPtdV25rhnCzry'
WHERE email = 'admin@sisge.com';

-- Verificar
SELECT id, nombre, email, rol FROM usuarios;

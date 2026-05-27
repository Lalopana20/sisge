-- ============================================================
--  SISGE - Sistema de Gestión de Almacén
--  Base de datos: sisge_almacen
-- ============================================================

CREATE DATABASE IF NOT EXISTS sisge_almacen
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE sisge_almacen;

-- ------------------------------------------------------------
-- USUARIOS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  nombre        VARCHAR(100) NOT NULL,
  username      VARCHAR(50)  NOT NULL UNIQUE,
  email         VARCHAR(150) NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  rol           ENUM('admin','supervisor','operario') NOT NULL DEFAULT 'operario',
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- CATEGORÍAS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categorias (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  nombre      VARCHAR(100) NOT NULL UNIQUE,
  descripcion TEXT,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- SUBCATEGORÍAS (pertenecen a una categoría padre)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS subcategorias (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  id_categoria  INT NOT NULL,
  nombre        VARCHAR(100) NOT NULL,
  descripcion   TEXT,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_categoria) REFERENCES categorias(id) ON DELETE RESTRICT,
  UNIQUE KEY uk_subcat_cat_nombre (id_categoria, nombre)
);

-- ------------------------------------------------------------
-- PRODUCTOS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS productos (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  nombre            VARCHAR(150) NOT NULL,
  descripcion       TEXT,
  id_categoria      INT NOT NULL,
  id_subcategoria   INT NULL,
  stock_actual      DECIMAL(10,2) NOT NULL DEFAULT 0,
  stock_minimo      DECIMAL(10,2) NOT NULL DEFAULT 0,
  unidad_medida     VARCHAR(30)   NOT NULL DEFAULT 'unidad',
  created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_categoria)    REFERENCES categorias(id)    ON DELETE RESTRICT,
  FOREIGN KEY (id_subcategoria) REFERENCES subcategorias(id) ON DELETE SET NULL
);

-- ------------------------------------------------------------
-- MOVIMIENTOS (entradas, salidas, devoluciones, ajustes)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS movimientos (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  id_producto      INT NOT NULL,
  tipo             ENUM('ENTRADA','SALIDA','DEVOLUCION','AJUSTE') NOT NULL,
  cantidad         DECIMAL(10,2) NOT NULL,
  stock_anterior   DECIMAL(10,2) NOT NULL,
  stock_nuevo      DECIMAL(10,2) NOT NULL,
  motivo           VARCHAR(200),
  referencia_doc   VARCHAR(100),          -- N° orden de compra, guía, etc.
  id_usuario       INT NOT NULL,          -- quién registró el movimiento
  id_tecnico       INT,                   -- técnico que lleva el material (salidas)
  id_orden_trabajo VARCHAR(50),           -- OT asociada
  observaciones    TEXT,
  fecha            TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_producto) REFERENCES productos(id)  ON DELETE RESTRICT,
  FOREIGN KEY (id_usuario)  REFERENCES usuarios(id)   ON DELETE RESTRICT,
  FOREIGN KEY (id_tecnico)  REFERENCES usuarios(id)   ON DELETE SET NULL
);

-- ============================================================
-- DATOS INICIALES
-- ============================================================

-- Categorías para empresa de servicios técnicos y mantenimiento
INSERT INTO categorias (nombre, descripcion) VALUES
('Herramientas',               'Herramientas manuales y eléctricas de uso técnico'),
('Equipos y Maquinaria',       'Equipos de mayor valor asignados a proyectos'),
('Materiales Eléctricos',      'Insumos para instalaciones y mantenimiento eléctrico'),
('Materiales de Plomería',     'Insumos para sistemas de agua e hidráulica'),
('Repuestos y Componentes',    'Piezas de reemplazo para reparaciones'),
('Insumos de Mantenimiento',   'Lubricantes, desengrasantes y consumibles técnicos'),
('EPP',                        'Equipos de Protección Personal para el personal'),
('Materiales de Construcción', 'Materiales para trabajos civiles menores'),
('Consumibles de Almacén',     'Materiales administrativos y de embalaje');

-- Subcategorías (5 por categoría; el nombre es único dentro de cada categoría)
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Manuales'               FROM categorias WHERE nombre = 'Herramientas';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Eléctricas portátiles' FROM categorias WHERE nombre = 'Herramientas';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Medición'               FROM categorias WHERE nombre = 'Herramientas';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Neumáticas'             FROM categorias WHERE nombre = 'Herramientas';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Especializadas'         FROM categorias WHERE nombre = 'Herramientas';

INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Generadores'            FROM categorias WHERE nombre = 'Equipos y Maquinaria';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Compresores y bombas'   FROM categorias WHERE nombre = 'Equipos y Maquinaria';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Andamios y escaleras'   FROM categorias WHERE nombre = 'Equipos y Maquinaria';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Soldadura'              FROM categorias WHERE nombre = 'Equipos y Maquinaria';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Maquinaria ligera'      FROM categorias WHERE nombre = 'Equipos y Maquinaria';

INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Cables y conductores'   FROM categorias WHERE nombre = 'Materiales Eléctricos';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Interruptores y breakers' FROM categorias WHERE nombre = 'Materiales Eléctricos';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Tomacorrientes'         FROM categorias WHERE nombre = 'Materiales Eléctricos';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Canalización'           FROM categorias WHERE nombre = 'Materiales Eléctricos';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Iluminación'            FROM categorias WHERE nombre = 'Materiales Eléctricos';

INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Tubería'                FROM categorias WHERE nombre = 'Materiales de Plomería';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Conexiones y codos'     FROM categorias WHERE nombre = 'Materiales de Plomería';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Llaves y válvulas'      FROM categorias WHERE nombre = 'Materiales de Plomería';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Selladores'             FROM categorias WHERE nombre = 'Materiales de Plomería';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Accesorios sanitarios'    FROM categorias WHERE nombre = 'Materiales de Plomería';

INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Motores y bombas'       FROM categorias WHERE nombre = 'Repuestos y Componentes';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Rodamientos y bandas'     FROM categorias WHERE nombre = 'Repuestos y Componentes';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Filtros'                FROM categorias WHERE nombre = 'Repuestos y Componentes';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Sensores y controles'     FROM categorias WHERE nombre = 'Repuestos y Componentes';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Piezas por equipo'      FROM categorias WHERE nombre = 'Repuestos y Componentes';

INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Lubricantes y grasas'   FROM categorias WHERE nombre = 'Insumos de Mantenimiento';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Desengrasantes'         FROM categorias WHERE nombre = 'Insumos de Mantenimiento';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Pinturas'               FROM categorias WHERE nombre = 'Insumos de Mantenimiento';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Adhesivos industriales' FROM categorias WHERE nombre = 'Insumos de Mantenimiento';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Abrasivos'              FROM categorias WHERE nombre = 'Insumos de Mantenimiento';

INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Cascos y barbijos'      FROM categorias WHERE nombre = 'EPP';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Guantes'                FROM categorias WHERE nombre = 'EPP';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Lentes y caretas'       FROM categorias WHERE nombre = 'EPP';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Calzado de seguridad'   FROM categorias WHERE nombre = 'EPP';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Arnés y línea de vida'  FROM categorias WHERE nombre = 'EPP';

INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Cemento y agregados'    FROM categorias WHERE nombre = 'Materiales de Construcción';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Bloques y ladrillos'    FROM categorias WHERE nombre = 'Materiales de Construcción';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Varilla y malla'        FROM categorias WHERE nombre = 'Materiales de Construcción';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Impermeabilizantes'     FROM categorias WHERE nombre = 'Materiales de Construcción';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Ferretería estructural' FROM categorias WHERE nombre = 'Materiales de Construcción';

INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Embalaje'               FROM categorias WHERE nombre = 'Consumibles de Almacén';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Etiquetas'              FROM categorias WHERE nombre = 'Consumibles de Almacén';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Papelería'              FROM categorias WHERE nombre = 'Consumibles de Almacén';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Contenedores'           FROM categorias WHERE nombre = 'Consumibles de Almacén';
INSERT INTO subcategorias (id_categoria, nombre) SELECT id, 'Limpieza de área'       FROM categorias WHERE nombre = 'Consumibles de Almacén';

-- Usuarios: ejecutar node scripts/setupUsuarios.js para crear/actualizar
-- Administradores (Fernando, Omar): usuario = Fernando / Omar — contraseña: Sisge26
-- Operarios (Santiago, Alvaro, Rodolfo, Antonio): contraseña: Sisge2026

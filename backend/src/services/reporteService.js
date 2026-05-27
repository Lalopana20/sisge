const db = require('../config/db');

const ReporteService = {
  // Resumen de movimientos agrupados por categoría
  async porCategoria({ fecha_inicio, fecha_fin } = {}) {
    let sql = `
      SELECT
        c.id,
        c.nombre AS categoria,
        SUM(CASE WHEN m.tipo IN ('ENTRADA','DEVOLUCION') THEN m.cantidad ELSE 0 END) AS total_entradas,
        SUM(CASE WHEN m.tipo = 'SALIDA' THEN m.cantidad ELSE 0 END)                 AS total_salidas,
        COUNT(m.id) AS total_movimientos
      FROM movimientos m
      JOIN productos  p ON m.id_producto   = p.id
      JOIN categorias c ON p.id_categoria  = c.id
      WHERE 1=1
    `;
    const params = [];
    if (fecha_inicio) { sql += ' AND DATE(m.fecha) >= ?'; params.push(fecha_inicio); }
    if (fecha_fin)    { sql += ' AND DATE(m.fecha) <= ?'; params.push(fecha_fin); }
    sql += ' GROUP BY c.id, c.nombre ORDER BY c.nombre';

    const [rows] = await db.query(sql, params);
    return rows;
  },

  // Resumen de movimientos por producto
  async porProducto({ id_categoria, fecha_inicio, fecha_fin } = {}) {
    let sql = `
      SELECT
        p.id,
        p.nombre        AS producto,
        c.nombre        AS categoria,
        p.stock_actual,
        p.stock_minimo,
        p.unidad_medida,
        SUM(CASE WHEN m.tipo IN ('ENTRADA','DEVOLUCION') THEN m.cantidad ELSE 0 END) AS total_entradas,
        SUM(CASE WHEN m.tipo = 'SALIDA' THEN m.cantidad ELSE 0 END)                 AS total_salidas
      FROM productos p
      JOIN categorias c ON p.id_categoria = c.id
      LEFT JOIN movimientos m ON m.id_producto = p.id
        ${fecha_inicio ? 'AND DATE(m.fecha) >= ?' : ''}
        ${fecha_fin    ? 'AND DATE(m.fecha) <= ?' : ''}
      WHERE 1=1
    `;
    const params = [];
    // Los parámetros de fecha van en el ON del JOIN
    if (fecha_inicio) params.push(fecha_inicio);
    if (fecha_fin)    params.push(fecha_fin);
    if (id_categoria) { sql += ' AND p.id_categoria = ?'; params.push(id_categoria); }
    sql += ' GROUP BY p.id ORDER BY p.nombre';

    const [rows] = await db.query(sql, params);
    return rows;
  },

  // Productos con stock bajo el mínimo
  async stockBajo() {
    const [rows] = await db.query(`
      SELECT p.*, c.nombre AS categoria,
             (p.stock_minimo - p.stock_actual) AS faltante
      FROM productos p
      JOIN categorias c ON p.id_categoria = c.id
      WHERE p.stock_actual <= p.stock_minimo
      ORDER BY faltante DESC
    `);
    return rows;
  },

  // Dashboard: totales generales
  async dashboard() {
    const [[totales]] = await db.query(`
      SELECT
        (SELECT COUNT(*) FROM productos)   AS total_productos,
        (SELECT COUNT(*) FROM categorias)  AS total_categorias,
        (SELECT COUNT(*) FROM movimientos WHERE DATE(fecha) = CURDATE()) AS movimientos_hoy,
        (SELECT COUNT(*) FROM productos WHERE stock_actual <= stock_minimo) AS productos_stock_bajo,
        (SELECT COUNT(*)
         FROM ubicaciones_material u
         JOIN movimientos m ON u.id_movimiento = m.id
         WHERE u.estado != 'DEVUELTO'
           AND DATEDIFF(CURDATE(), DATE(m.fecha)) >= 7
        ) AS alertas_material
    `);
    return totales;
  },

  // ── Dashboard completo (KPIs + listas rápidas) ──────────────────────────
  async dashboardCompleto() {
    const [[{ total_productos }]] = await db.query('SELECT COUNT(*) AS total_productos FROM productos WHERE activo = 1');
    const [[{ total_movimientos }]] = await db.query('SELECT COUNT(*) AS total_movimientos FROM movimientos');
    const [[{ stock_bajo }]] = await db.query('SELECT COUNT(*) AS stock_bajo FROM productos WHERE stock_actual <= stock_minimo AND activo = 1');
    const [[{ total_ubicaciones }]] = await db.query('SELECT COUNT(*) AS total_ubicaciones FROM ubicaciones_material WHERE estado != ?', ['DEVUELTO']);
    const [[{ alertas }]] = await db.query(
      `SELECT COUNT(*) AS alertas FROM ubicaciones_material u
       JOIN movimientos m ON u.id_movimiento = m.id
       WHERE u.estado != 'DEVUELTO' AND DATEDIFF(CURDATE(), DATE(m.fecha)) >= 7`,
    );
    const [movimientos_por_tipo] = await db.query('SELECT tipo, COUNT(*) AS total FROM movimientos GROUP BY tipo');
    const [movimientos_recientes] = await db.query(
      `SELECT m.*, p.nombre AS producto FROM movimientos m
       JOIN productos p ON m.id_producto = p.id ORDER BY m.fecha DESC LIMIT 10`,
    );
    const [productos_bajo] = await db.query(
      `SELECT p.*, c.nombre AS categoria FROM productos p
       JOIN categorias c ON p.id_categoria = c.id
       WHERE p.stock_actual <= p.stock_minimo AND p.activo = 1 ORDER BY p.stock_actual ASC LIMIT 10`,
    );
    const [top_almacenados] = await db.query(
      `SELECT p.*, c.nombre AS categoria FROM productos p
       JOIN categorias c ON p.id_categoria = c.id
       WHERE p.activo = 1 ORDER BY p.stock_actual DESC LIMIT 10`,
    );
    return {
      total_productos, total_movimientos, stock_bajo, total_ubicaciones, alertas,
      movimientos_por_tipo, movimientos_recientes, productos_bajo, top_almacenados,
    };
  },

  // ── Reporte por categoría (productos por categoría) ──────────────────────
  async reportePorCategoria() {
    const [rows] = await db.query(
      `SELECT c.id, c.nombre,
              COUNT(p.id) AS total_productos,
              SUM(p.stock_actual) AS stock_total,
              MIN(p.stock_actual) AS stock_min
       FROM categorias c
       LEFT JOIN productos p ON c.id = p.id_categoria AND p.activo = 1
       WHERE c.activo = 1
       GROUP BY c.id, c.nombre
       ORDER BY c.nombre`,
    );
    return rows;
  },

  // ── Reporte por producto (con filtros de categoría/subcategoría) ────────
  async reportePorProducto({ id_categoria, id_subcategoria } = {}) {
    let sql = `
      SELECT p.id, p.nombre, p.stock_actual, p.stock_minimo, p.unidad_medida,
             c.nombre AS categoria, s.nombre AS subcategoria,
             (SELECT COUNT(*) FROM movimientos m WHERE m.id_producto = p.id) AS total_movimientos
      FROM productos p
      JOIN categorias c ON p.id_categoria = c.id
      LEFT JOIN subcategorias s ON p.id_subcategoria = s.id
      WHERE p.activo = 1
    `;
    const params = [];
    if (id_categoria)    { sql += ' AND p.id_categoria = ?';    params.push(id_categoria); }
    if (id_subcategoria) { sql += ' AND p.id_subcategoria = ?'; params.push(id_subcategoria); }
    sql += ' ORDER BY p.nombre';
    const [rows] = await db.query(sql, params);
    return rows;
  },

  // ── Reporte stock bajo (con diferencia) ──────────────────────────────────
  async reporteStockBajo() {
    const [rows] = await db.query(
      `SELECT p.*, c.nombre AS categoria
       FROM productos p
       JOIN categorias c ON p.id_categoria = c.id
       WHERE p.stock_actual <= p.stock_minimo AND p.activo = 1
       ORDER BY (p.stock_actual - p.stock_minimo) ASC`,
    );
    return rows;
  },

  // ── Reporte por técnico (ubicaciones pendientes) ─────────────────────────
  async reportePorTecnico() {
    const [rows] = await db.query(
      `SELECT u.id, u.nombre,
              COUNT(um.id) AS total_ubicaciones,
              SUM(CASE WHEN um.estado != 'DEVUELTO' THEN 1 ELSE 0 END) AS pendientes
       FROM usuarios u
       LEFT JOIN ubicaciones_material um ON u.id = um.id_tecnico
       WHERE u.activo = 1
       GROUP BY u.id, u.nombre
       ORDER BY pendientes DESC`,
    );
    return rows;
  },

  // ── Datos para exportación Excel ─────────────────────────────────────────
  async exportarData(tipo) {
    const TIPOS_VALIDOS = ['productos', 'movimientos', 'ubicaciones'];
    if (tipo && !TIPOS_VALIDOS.includes(tipo)) {
      throw Object.assign(new Error(`Tipo inválido: ${tipo}. Use: ${TIPOS_VALIDOS.join(', ')}`), { status: 400 });
    }
    const data = {};
    if (!tipo || tipo === 'productos') {
      const [rows] = await db.query(
        `SELECT p.id, p.nombre, c.nombre AS categoria, p.stock_actual, p.stock_minimo, p.unidad_medida
         FROM productos p JOIN categorias c ON p.id_categoria = c.id
         WHERE p.activo = 1 ORDER BY p.nombre`,
      );
      data.productos = rows;
    }
    if (!tipo || tipo === 'movimientos') {
      const [rows] = await db.query(
        `SELECT m.id, p.nombre AS producto, m.tipo, m.cantidad, m.stock_anterior, m.stock_nuevo, u.nombre AS usuario, m.fecha
         FROM movimientos m JOIN productos p ON m.id_producto = p.id JOIN usuarios u ON m.id_usuario = u.id
         ORDER BY m.fecha DESC`,
      );
      data.movimientos = rows;
    }
    if (!tipo || tipo === 'ubicaciones') {
      const [rows] = await db.query(
        `SELECT u.id, p.nombre AS producto, t.nombre AS tecnico, u.ubicacion, u.estado, u.fecha_esperada_dev
         FROM ubicaciones_material u JOIN productos p ON u.id_producto = p.id JOIN usuarios t ON u.id_tecnico = t.id
         ORDER BY u.estado, u.fecha_esperada_dev`,
      );
      data.ubicaciones = rows;
    }
    return data;
  },

  // Consumo de material por técnico (solo movimientos de SALIDA y DEVOLUCION)
  async porTecnico({ id_tecnico, fecha_inicio, fecha_fin } = {}) {
    // Resumen agregado por técnico
    let sqlResumen = `
      SELECT
        t.id                                                              AS id_tecnico,
        t.nombre                                                          AS tecnico,
        COUNT(m.id)                                                       AS total_movimientos,
        SUM(CASE WHEN m.tipo = 'SALIDA'     THEN m.cantidad ELSE 0 END)  AS total_salidas,
        SUM(CASE WHEN m.tipo = 'DEVOLUCION' THEN m.cantidad ELSE 0 END)  AS total_devoluciones,
        SUM(CASE WHEN m.tipo = 'SALIDA'     THEN m.cantidad ELSE 0 END)
          - SUM(CASE WHEN m.tipo = 'DEVOLUCION' THEN m.cantidad ELSE 0 END) AS neto_consumido
      FROM movimientos m
      JOIN usuarios t ON m.id_tecnico = t.id
      WHERE m.tipo IN ('SALIDA', 'DEVOLUCION')
    `;
    const paramsResumen = [];
    if (id_tecnico)   { sqlResumen += ' AND m.id_tecnico = ?';    paramsResumen.push(id_tecnico); }
    if (fecha_inicio) { sqlResumen += ' AND DATE(m.fecha) >= ?';  paramsResumen.push(fecha_inicio); }
    if (fecha_fin)    { sqlResumen += ' AND DATE(m.fecha) <= ?';  paramsResumen.push(fecha_fin); }
    sqlResumen += ' GROUP BY t.id, t.nombre ORDER BY neto_consumido DESC';

    // Detalle de productos consumidos por técnico
    let sqlDetalle = `
      SELECT
        t.id                                                              AS id_tecnico,
        t.nombre                                                          AS tecnico,
        p.nombre                                                          AS producto,
        c.nombre                                                          AS categoria,
        p.unidad_medida,
        SUM(CASE WHEN m.tipo = 'SALIDA'     THEN m.cantidad ELSE 0 END)  AS salidas,
        SUM(CASE WHEN m.tipo = 'DEVOLUCION' THEN m.cantidad ELSE 0 END)  AS devoluciones,
        SUM(CASE WHEN m.tipo = 'SALIDA'     THEN m.cantidad ELSE 0 END)
          - SUM(CASE WHEN m.tipo = 'DEVOLUCION' THEN m.cantidad ELSE 0 END) AS neto
      FROM movimientos m
      JOIN usuarios   t ON m.id_tecnico   = t.id
      JOIN productos  p ON m.id_producto  = p.id
      JOIN categorias c ON p.id_categoria = c.id
      WHERE m.tipo IN ('SALIDA', 'DEVOLUCION')
    `;
    const paramsDetalle = [];
    if (id_tecnico)   { sqlDetalle += ' AND m.id_tecnico = ?';    paramsDetalle.push(id_tecnico); }
    if (fecha_inicio) { sqlDetalle += ' AND DATE(m.fecha) >= ?';  paramsDetalle.push(fecha_inicio); }
    if (fecha_fin)    { sqlDetalle += ' AND DATE(m.fecha) <= ?';  paramsDetalle.push(fecha_fin); }
    sqlDetalle += ' GROUP BY t.id, t.nombre, p.id, p.nombre, c.nombre, p.unidad_medida ORDER BY t.nombre, neto DESC';

    const [[resumen], [detalle]] = await Promise.all([
      db.query(sqlResumen, paramsResumen),
      db.query(sqlDetalle, paramsDetalle),
    ]);

    return { resumen, detalle };
  },
};

module.exports = ReporteService;

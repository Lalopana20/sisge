const db = require('../config/db');

const SubcategoriaModel = {
  async listar({ id_categoria, page, limit } = {}) {
    let sql = `
      SELECT s.*, c.nombre AS categoria
      FROM subcategorias s
      JOIN categorias c ON s.id_categoria = c.id
    `;
    const params = [];
    if (id_categoria) {
      sql += ' WHERE s.id_categoria = ?';
      params.push(id_categoria);
    }
    sql += ' ORDER BY c.nombre, s.nombre';

    if (page && limit) {
      const countSql = `SELECT COUNT(*) AS total FROM subcategorias${id_categoria ? ' WHERE id_categoria = ?' : ''}`;
      const [[{ total }]] = await db.query(countSql, id_categoria ? [id_categoria] : []);
      const offset = (Math.max(1, page) - 1) * limit;
      sql += ' LIMIT ? OFFSET ?';
      params.push(Number(limit), offset);
      const [rows] = await db.query(sql, params);
      return { data: rows, total, page: Number(page), limit: Number(limit) };
    }

    const [rows] = await db.query(sql, params);
    return rows;
  },

  async findById(id) {
    const [rows] = await db.query(
      `SELECT s.*, c.nombre AS categoria
       FROM subcategorias s
       JOIN categorias c ON s.id_categoria = c.id
       WHERE s.id = ?`,
      [id],
    );
    return rows[0] || null;
  },

  async crear({ id_categoria, nombre, descripcion }) {
    const [result] = await db.query(
      'INSERT INTO subcategorias (id_categoria, nombre, descripcion) VALUES (?, ?, ?)',
      [id_categoria, nombre, descripcion || null],
    );
    return result.insertId;
  },

  async actualizar(id, { id_categoria, nombre, descripcion }) {
    const [result] = await db.query(
      'UPDATE subcategorias SET id_categoria = ?, nombre = ?, descripcion = ? WHERE id = ?',
      [id_categoria, nombre, descripcion || null, id],
    );
    return result.affectedRows;
  },

  async eliminar(id) {
    const [result] = await db.query('DELETE FROM subcategorias WHERE id = ?', [id]);
    return result.affectedRows;
  },
};

module.exports = SubcategoriaModel;

const db = require('../config/db');

const UsuarioModel = {
  async findByUsername(username) {
    const [rows] = await db.query('SELECT * FROM usuarios WHERE username = ? AND activo = 1', [username]);
    return rows[0] || null;
  },

  async findByEmail(email) {
    const [rows] = await db.query('SELECT * FROM usuarios WHERE email = ?', [email]);
    return rows[0] || null;
  },

  async findById(id) {
    const [rows] = await db.query(
      'SELECT id, nombre, username, email, rol, created_at FROM usuarios WHERE id = ? AND activo = 1', [id],
    );
    return rows[0] || null;
  },

  async crear({ nombre, username, email, password_hash, rol = 'operario' }) {
    const [result] = await db.query(
      'INSERT INTO usuarios (nombre, username, email, password_hash, rol) VALUES (?, ?, ?, ?, ?)',
      [nombre, username, email || null, password_hash, rol],
    );
    return result.insertId;
  },

  async listar({ page, limit } = {}) {
    let sql = 'SELECT id, nombre, username, email, rol, created_at FROM usuarios WHERE activo = 1 ORDER BY nombre';
    const params = [];

    if (page && limit) {
      const [[{ total }]] = await db.query('SELECT COUNT(*) AS total FROM usuarios WHERE activo = 1');
      const offset = (Math.max(1, page) - 1) * limit;
      sql += ' LIMIT ? OFFSET ?';
      params.push(Number(limit), offset);
      const [rows] = await db.query(sql, params);
      return { data: rows, total, page: Number(page), limit: Number(limit) };
    }

    const [rows] = await db.query(sql);
    return rows;
  },

  async actualizar(id, { nombre, username, email, rol, password_hash }) {
    const campos = [];
    const vals   = [];
    if (nombre !== undefined)        { campos.push('nombre = ?');        vals.push(nombre); }
    if (username !== undefined)      { campos.push('username = ?');      vals.push(username); }
    if (email !== undefined)         { campos.push('email = ?');         vals.push(email); }
    if (rol !== undefined)           { campos.push('rol = ?');           vals.push(rol); }
    if (password_hash !== undefined) { campos.push('password_hash = ?'); vals.push(password_hash); }
    if (!campos.length) return 0;
    vals.push(id);
    const [result] = await db.query(
      `UPDATE usuarios SET ${campos.join(', ')} WHERE id = ?`,
      vals,
    );
    return result.affectedRows;
  },

  async eliminar(id) {
    const [result] = await db.query(
      'UPDATE usuarios SET activo = 0 WHERE id = ?',
      [id],
    );
    return result.affectedRows;
  },

  async tieneMovimientos(id) {
    const [rows] = await db.query(
      'SELECT COUNT(*) AS total FROM movimientos WHERE id_usuario = ? OR id_tecnico = ?',
      [id, id],
    );
    return rows[0].total > 0;
  },
};

module.exports = UsuarioModel;

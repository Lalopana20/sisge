const db = require('../config/db');

const PermisoModel = {
  /**
   * Obtiene los permisos de un rol para un módulo específico
   */
  async obtenerPermiso(rol, modulo) {
    const [rows] = await db.query(
      'SELECT * FROM permisos WHERE rol = ? AND modulo = ?',
      [rol, modulo],
    );
    return rows[0] || null;
  },

  /**
   * Obtiene todos los permisos de un rol
   */
  async obtenerPermisosPorRol(rol) {
    const [rows] = await db.query(
      'SELECT * FROM permisos WHERE rol = ? ORDER BY modulo',
      [rol],
    );
    return rows;
  },

  /**
   * Verifica si un rol tiene permiso para una acción específica
   */
  async tienePermiso(rol, modulo, accion) {
    const permiso = await this.obtenerPermiso(rol, modulo);
    if (!permiso) return false;

    switch (accion) {
      case 'ver':      return permiso.puede_ver;
      case 'crear':    return permiso.puede_crear;
      case 'editar':   return permiso.puede_editar;
      case 'eliminar': return permiso.puede_eliminar;
      default:         return false;
    }
  },

  /**
   * Actualiza permisos de un rol para un módulo
   */
  async actualizarPermiso(rol, modulo, { puede_ver, puede_crear, puede_editar, puede_eliminar }) {
    const [result] = await db.query(
      `INSERT INTO permisos (rol, modulo, puede_ver, puede_crear, puede_editar, puede_eliminar)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
       puede_ver = VALUES(puede_ver),
       puede_crear = VALUES(puede_crear),
       puede_editar = VALUES(puede_editar),
       puede_eliminar = VALUES(puede_eliminar)`,
      [rol, modulo, puede_ver, puede_crear, puede_editar, puede_eliminar],
    );
    return result.affectedRows;
  },

  /**
   * Obtiene los módulos visibles para un rol
   */
  async obtenerModulosVisibles(rol) {
    const [rows] = await db.query(
      'SELECT modulo FROM permisos WHERE rol = ? AND puede_ver = TRUE ORDER BY modulo',
      [rol],
    );
    return rows.map(r => r.modulo);
  },
};

module.exports = PermisoModel;

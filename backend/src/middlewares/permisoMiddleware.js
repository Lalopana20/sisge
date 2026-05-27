const PermisoModel = require('../models/permisoModel');
const logger = require('../utils/logger');

/**
 * Middleware para verificar permisos basados en rol y módulo
 * @param {string} modulo - Nombre del módulo (productos, categorias, etc.)
 * @param {string} accion - Acción a verificar (ver, crear, editar, eliminar)
 */
const verificarPermiso = (modulo, accion) => {
  return async (req, res, next) => {
    try {
      const usuario = req.usuario; // Viene del authMiddleware

      if (!usuario) {
        return res.status(401).json({ error: 'No autenticado' });
      }

      // Los admin siempre tienen acceso total
      if (usuario.rol === 'admin') {
        return next();
      }

      // Verificar permiso específico
      const tienePermiso = await PermisoModel.tienePermiso(usuario.rol, modulo, accion);

      if (!tienePermiso) {
        logger.warn('Permiso denegado', { usuario: usuario.username, modulo, accion, rol: usuario.rol });
        return res.status(403).json({
          error: 'No tienes permisos para realizar esta acción',
          modulo,
          accion,
          rol: usuario.rol,
        });
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Middleware para verificar que el usuario sea admin
 */
const soloAdmin = (req, res, next) => {
  const usuario = req.usuario;

  if (!usuario || usuario.rol !== 'admin') {
    return res.status(403).json({
      error: 'Acceso denegado. Solo administradores.',
    });
  }

  next();
};

/**
 * Middleware para verificar que el usuario sea admin o supervisor
 */
const adminOSupervisor = (req, res, next) => {
  const usuario = req.usuario;

  if (!usuario || !['admin', 'supervisor'].includes(usuario.rol)) {
    return res.status(403).json({
      error: 'Acceso denegado. Requiere rol de administrador o supervisor.',
    });
  }

  next();
};

module.exports = {
  verificarPermiso,
  soloAdmin,
  adminOSupervisor,
};

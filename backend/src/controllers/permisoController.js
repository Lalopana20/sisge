const PermisoModel = require('../models/permisoModel');

const PermisoController = {
  async obtenerMisPermisos(req, res, next) {
    try {
      const { rol } = req.usuario;
      const permisos = await PermisoModel.obtenerPermisosPorRol(rol);

      const permisosMap = {};
      permisos.forEach(p => {
        permisosMap[p.modulo] = {
          ver: p.puede_ver,
          crear: p.puede_crear,
          editar: p.puede_editar,
          eliminar: p.puede_eliminar,
        };
      });

      res.json({ success: true, data: {
        rol,
        permisos: permisosMap,
        modulos_visibles: permisos.filter(p => p.puede_ver).map(p => p.modulo),
      }});
    } catch (error) {
      next(error);
    }
  },

  async listarTodos(req, res, next) {
    try {
      const roles = ['admin', 'supervisor', 'operario'];
      const resultado = {};

      for (const rol of roles) {
        resultado[rol] = await PermisoModel.obtenerPermisosPorRol(rol);
      }

      res.json({ success: true, data: resultado });
    } catch (error) {
      next(error);
    }
  },

  async actualizar(req, res, next) {
    try {
      const { rol, modulo, puede_ver, puede_crear, puede_editar, puede_eliminar } = req.body;

      await PermisoModel.actualizarPermiso(rol, modulo, {
        puede_ver: !!puede_ver,
        puede_crear: !!puede_crear,
        puede_editar: !!puede_editar,
        puede_eliminar: !!puede_eliminar,
      });

      res.json({ success: true, mensaje: 'Permisos actualizados correctamente' });
    } catch (error) {
      next(error);
    }
  },
};

module.exports = PermisoController;

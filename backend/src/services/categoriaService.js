const CategoriaModel = require('../models/categoriaModel');

const httpError = (status, message) => {
  const err = new Error(message); err.status = status; return err;
};

const CategoriaService = {
  async listar(filtros) {
    return CategoriaModel.listar(filtros);
  },

  async obtener(id) {
    const cat = await CategoriaModel.findById(id);
    if (!cat) throw httpError(404, 'Categoría no encontrada');
    return cat;
  },

  async crear(datos) {
    const id = await CategoriaModel.crear(datos);
    return CategoriaModel.findById(id);
  },

  async actualizar(id, datos) {
    await this.obtener(id);
    await CategoriaModel.actualizar(id, datos);
    return CategoriaModel.findById(id);
  },

  async eliminar(id) {
    await this.obtener(id);
    const filas = await CategoriaModel.eliminar(id);
    if (!filas) throw httpError(400, 'No se pudo eliminar la categoría');
    return { mensaje: 'Categoría eliminada correctamente' };
  },
};

module.exports = CategoriaService;

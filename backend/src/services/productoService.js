const ProductoModel      = require('../models/productoModel');
const CategoriaModel     = require('../models/categoriaModel');
const SubcategoriaModel  = require('../models/subcategoriaModel');

const httpError = (status, message) => {
  const err = new Error(message); err.status = status; return err;
};

const validarSubcategoria = async (id_subcategoria, id_categoria) => {
  if (!id_subcategoria) return;
  const sub = await SubcategoriaModel.findById(id_subcategoria);
  if (!sub) throw httpError(400, 'La subcategoría no existe');
  if (sub.id_categoria !== Number(id_categoria)) {
    throw httpError(400, 'La subcategoría no pertenece a la categoría seleccionada');
  }
};

const ProductoService = {
  async listar(filtros) {
    return ProductoModel.listar(filtros);
  },

  async obtener(id) {
    const prod = await ProductoModel.findById(id);
    if (!prod) throw httpError(404, 'Producto no encontrado');
    return prod;
  },

  async crear(datos) {
    const cat = await CategoriaModel.findById(datos.id_categoria);
    if (!cat) throw httpError(400, 'La categoría no existe');
    await validarSubcategoria(datos.id_subcategoria, datos.id_categoria);
    const id = await ProductoModel.crear({ ...datos, stock_actual: 0 });
    return ProductoModel.findById(id);
  },

  async actualizar(id, datos) {
    const actual = await this.obtener(id);
    const idCat  = datos.id_categoria ?? actual.id_categoria;
    if (datos.id_categoria) {
      const cat = await CategoriaModel.findById(datos.id_categoria);
      if (!cat) throw httpError(400, 'La categoría no existe');
    }
    const idSub = datos.id_subcategoria !== undefined ? datos.id_subcategoria : actual.id_subcategoria;
    await validarSubcategoria(idSub, idCat);
    await ProductoModel.actualizar(id, datos);
    return ProductoModel.findById(id);
  },

  async eliminar(id) {
    await this.obtener(id);
    await ProductoModel.eliminar(id);
    return { mensaje: 'Producto eliminado correctamente' };
  },

  async stockBajo() {
    return ProductoModel.stockBajo();
  },
};

module.exports = ProductoService;

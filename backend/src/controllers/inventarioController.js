const MovimientoService = require('../services/movimientoService');
const audit             = require('../helpers/auditoriaHelper');

const MovimientoController = {
  async registrar(req, res, next) {
    try {
      const data = await MovimientoService.registrar(req.body, req.usuario.id);
      await audit.registrar(req, {
        accion: 'REGISTRAR_MOVIMIENTO',
        modulo: 'movimientos',
        entidad_id: data.id,
        entidad_nombre: `${data.tipo} — ${data.producto}`,
        detalle: {
          tipo: data.tipo,
          producto: data.producto,
          cantidad: data.cantidad,
          stock_anterior: data.stock_anterior,
          stock_nuevo: data.stock_nuevo,
        },
      });
      res.status(201).json({ success: true, data });
    } catch (err) { next(err); }
  },

  async listar(req, res, next) {
    try {
      const data = await MovimientoService.listar(req.query);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  },

  async obtener(req, res, next) {
    try {
      const data = await MovimientoService.obtener(req.params.id);
      res.json({ success: true, data });
    } catch (err) { next(err); }
  },
};

module.exports = MovimientoController;

const Joi = require('joi');

const crear = Joi.object({
  id_producto:          Joi.number().integer().required(),
  tipo:                 Joi.string().valid('ENTRADA', 'SALIDA', 'DEVOLUCION', 'AJUSTE').required(),
  cantidad:             Joi.number().min(0).required(),
  motivo:               Joi.string().allow('', null).optional(),
  referencia_doc:       Joi.string().allow('', null).optional(),
  id_tecnico:           Joi.number().integer().allow(null).optional(),
  id_orden_trabajo:     Joi.string().allow('', null).optional(),
  id_movimiento_origen: Joi.number().integer().allow(null).optional(),
  observaciones:        Joi.string().allow('', null).optional(),
});

module.exports = { crear };

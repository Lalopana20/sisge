const Joi = require('joi');

const ROLES_VALIDOS = ['admin', 'supervisor', 'operario'];

const actualizar = Joi.object({
  rol:          Joi.string().valid(...ROLES_VALIDOS).required(),
  modulo:       Joi.string().min(2).required(),
  puede_ver:    Joi.boolean().default(false),
  puede_crear:  Joi.boolean().default(false),
  puede_editar: Joi.boolean().default(false),
  puede_eliminar: Joi.boolean().default(false),
});

module.exports = { actualizar };

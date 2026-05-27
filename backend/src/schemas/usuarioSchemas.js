const Joi = require('joi');

const crear = Joi.object({
  nombre:   Joi.string().min(2).required(),
  username: Joi.string().min(3).alphanum().required(),
  email:    Joi.string().email().allow('', null).optional(),
  password: Joi.string().min(6).required(),
  rol:      Joi.string().valid('admin', 'operario', 'supervisor').default('operario'),
});

const actualizar = Joi.object({
  nombre:   Joi.string().min(2).optional(),
  username: Joi.string().min(3).alphanum().optional(),
  email:    Joi.string().email().allow('', null).optional(),
  password: Joi.string().min(6).optional(),
  rol:      Joi.string().valid('admin', 'operario', 'supervisor').optional(),
}).min(1);

module.exports = { crear, actualizar };

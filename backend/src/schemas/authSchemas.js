const Joi = require('joi');

const login = Joi.object({
  username: Joi.string().min(3).required(),
  password: Joi.string().min(6).required(),
});

const registro = Joi.object({
  nombre:   Joi.string().min(2).required(),
  username: Joi.string().min(3).alphanum().required(),
  email:    Joi.string().email().allow('', null).optional(),
  password: Joi.string().min(6).required(),
  rol:      Joi.string().valid('admin', 'operario', 'supervisor').default('operario'),
});

const password = Joi.object({
  password_actual: Joi.string().min(6).required(),
  password_nueva:  Joi.string().min(6).required(),
});

module.exports = { login, registro, password };

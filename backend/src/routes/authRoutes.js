const router       = require('express').Router();
const ctrl         = require('../controllers/authController');
const validate     = require('../middlewares/validateMiddleware');
const auth         = require('../middlewares/authMiddleware');
const { soloAdmin } = require('../middlewares/permisoMiddleware');
const { loginLimiter, strictLimiter } = require('../middlewares/rateLimitMiddleware');
const UsuarioModel = require('../models/usuarioModel');
const AuthSchemas  = require('../schemas/authSchemas');

router.post('/login', loginLimiter, validate(AuthSchemas.login), ctrl.login);
router.post('/logout', ctrl.logout);
router.get('/me',     auth, ctrl.me);
router.patch('/password', auth, strictLimiter, validate(AuthSchemas.password), ctrl.cambiarPassword);
router.post('/registrar', auth, soloAdmin, validate(AuthSchemas.registro), ctrl.registrar);

router.get('/usuarios', auth, soloAdmin, async (req, res, next) => {
  try {
    const data = await UsuarioModel.listar(req.query);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

module.exports = router;

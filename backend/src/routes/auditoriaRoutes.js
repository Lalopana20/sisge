const router       = require('express').Router();
const ctrl         = require('../controllers/auditoriaController');
const auth         = require('../middlewares/authMiddleware');
const { soloAdmin } = require('../middlewares/permisoMiddleware');

router.get('/', auth, soloAdmin, ctrl.listar);

module.exports = router;

const router       = require('express').Router();
const ctrl         = require('../controllers/reporteController');
const auth         = require('../middlewares/authMiddleware');
const { verificarPermiso } = require('../middlewares/permisoMiddleware');

router.get('/dashboard',     auth, verificarPermiso('reportes', 'ver'), ctrl.dashboard);
router.get('/por-categoria', auth, verificarPermiso('reportes', 'ver'), ctrl.porCategoria);
router.get('/por-producto',  auth, verificarPermiso('reportes', 'ver'), ctrl.porProducto);
router.get('/stock-bajo',    auth, verificarPermiso('reportes', 'ver'), ctrl.stockBajo);
router.get('/por-tecnico',   auth, verificarPermiso('reportes', 'ver'), ctrl.porTecnico);
router.get('/exportar',      auth, verificarPermiso('reportes', 'ver'), ctrl.exportar);

module.exports = router;

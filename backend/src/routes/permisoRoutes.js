const express = require('express');
const router = express.Router();
const PermisoController = require('../controllers/permisoController');
const authMiddleware = require('../middlewares/authMiddleware');
const { soloAdmin } = require('../middlewares/permisoMiddleware');
const validate = require('../middlewares/validateMiddleware');
const PermisoSchemas = require('../schemas/permisoSchemas');

router.get('/mis-permisos', authMiddleware, PermisoController.obtenerMisPermisos);
router.get('/', authMiddleware, soloAdmin, PermisoController.listarTodos);
router.put('/', authMiddleware, soloAdmin, validate(PermisoSchemas.actualizar), PermisoController.actualizar);

module.exports = router;

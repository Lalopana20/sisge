const bcrypt       = require('bcryptjs');
const jwt          = require('jsonwebtoken');
const db           = require('../config/db');
const UsuarioModel = require('../models/usuarioModel');
const PermisoModel = require('../models/permisoModel');
const logSecurity  = require('../utils/securityLogger');

// Helper para crear errores con status HTTP
const httpError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

const AuthService = {
  async login(username, password) {
    // Normalizar username a minúsculas para login case-insensitive
    const usernameLower = username.toLowerCase();
    const usuario = await UsuarioModel.findByUsername(usernameLower);

    if (!usuario) {
      logSecurity('LOGIN_FAILED', {
        username: usernameLower,
        reason: 'USER_NOT_FOUND',
      });
      throw httpError(401, 'Credenciales incorrectas');
    }

    const valido = await bcrypt.compare(password, usuario.password_hash);

    if (!valido) {
      logSecurity('LOGIN_FAILED', {
        username: usernameLower,
        userId: usuario.id,
        reason: 'INVALID_PASSWORD',
      });
      throw httpError(401, 'Credenciales incorrectas');
    }

    const token = jwt.sign(
      { id: usuario.id, nombre: usuario.nombre, username: usuario.username, email: usuario.email, rol: usuario.rol },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' },
    );

    // Obtener permisos del usuario
    const permisos = await PermisoModel.obtenerPermisosPorRol(usuario.rol);
    const permisosMap = {};
    permisos.forEach(p => {
      permisosMap[p.modulo] = {
        ver: p.puede_ver,
        crear: p.puede_crear,
        editar: p.puede_editar,
        eliminar: p.puede_eliminar,
      };
    });

    // Log de login exitoso
    logSecurity('LOGIN_SUCCESS', {
      username: usernameLower,
      userId: usuario.id,
      rol: usuario.rol,
    });

    return {
      token,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        username: usuario.username,
        email: usuario.email,
        rol: usuario.rol,
      },
      permisos: permisosMap,
      modulos_visibles: permisos.filter(p => p.puede_ver).map(p => p.modulo),
    };
  },

  async registrar({ nombre, username, email, password, rol }) {
    // Normalizar username a minúsculas
    const usernameLower = username.toLowerCase();
    const existe = await UsuarioModel.findByUsername(usernameLower);
    if (existe) throw httpError(409, 'El nombre de usuario ya está en uso');

    const password_hash = await bcrypt.hash(password, 10);
    const id = await UsuarioModel.crear({ nombre, username: usernameLower, email: email || null, password_hash, rol });
    return id;
  },

  async obtenerPerfil(id) {
    const usuario = await UsuarioModel.findById(id);
    if (!usuario) throw httpError(401, 'Usuario no encontrado');
    return usuario;
  },

  async cambiarPassword(id, password_actual, password_nueva) {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      const usuario = await UsuarioModel.findById(id);
      if (!usuario) throw httpError(404, 'Usuario no encontrado');

      const [rows] = await conn.query(
        'SELECT password_hash FROM usuarios WHERE id = ?', [id],
      );
      const valido = await bcrypt.compare(password_actual, rows[0].password_hash);
      if (!valido) throw httpError(401, 'La contraseña actual es incorrecta');

      const password_hash = await bcrypt.hash(password_nueva, 10);
      await UsuarioModel.actualizar(id, { password_hash });

      await conn.commit();
      return { mensaje: 'Contraseña actualizada correctamente' };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async invalidarToken(token, id_usuario) {
    const decoded = jwt.decode(token);
    if (!decoded || !decoded.exp) return;
    const tokenHash = require('crypto').createHash('sha256').update(token).digest('hex');
    const fechaExp = new Date(decoded.exp * 1000);
    await db.query(
      'INSERT INTO sesiones_invalidas (token_hash, id_usuario, fecha_exp) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE id=id',
      [tokenHash, id_usuario || decoded.id, fechaExp],
    );
  },
};

module.exports = AuthService;

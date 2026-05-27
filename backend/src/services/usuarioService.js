const bcrypt       = require('bcryptjs');
const db           = require('../config/db');
const UsuarioModel = require('../models/usuarioModel');

const httpError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

const UsuarioService = {
  async listar(filtros) {
    return UsuarioModel.listar(filtros);
  },

  async obtener(id) {
    const u = await UsuarioModel.findById(id);
    if (!u) throw httpError(404, 'Usuario no encontrado');
    return u;
  },

  async crear({ nombre, username, email, password, rol }) {
    const usernameLower = username.toLowerCase();

    const existe = await UsuarioModel.findByUsername(usernameLower);
    if (existe) throw httpError(409, 'El nombre de usuario ya está en uso');

    if (email) {
      const existeEmail = await UsuarioModel.findByEmail(email);
      if (existeEmail) throw httpError(409, 'El email ya está registrado');
    }

    const password_hash = await bcrypt.hash(password, 10);
    const id = await UsuarioModel.crear({
      nombre,
      username: usernameLower,
      email: email || null,
      password_hash,
      rol,
    });
    return UsuarioModel.findById(id);
  },

  async actualizar(id, datos) {
    const usuario = await this.obtener(id);

    if (datos.rol && usuario.rol === 'admin' && datos.rol !== 'admin') {
      const [rows] = await db.query(
        'SELECT COUNT(*) as total FROM usuarios WHERE rol = "admin"',
      );
      if (rows[0].total <= 1) {
        throw httpError(400, 'No puedes cambiar el rol del último administrador del sistema');
      }
    }

    if (datos.username) {
      datos.username = datos.username.toLowerCase();
      const otro = await UsuarioModel.findByUsername(datos.username);
      if (otro && otro.id !== parseInt(id)) {
        throw httpError(409, 'El nombre de usuario ya está en uso');
      }
    }

    if (datos.email) {
      const otro = await UsuarioModel.findByEmail(datos.email);
      if (otro && otro.id !== parseInt(id)) {
        throw httpError(409, 'El email ya está en uso');
      }
    }

    if (datos.password) {
      datos.password_hash = await bcrypt.hash(datos.password, 10);
      delete datos.password;
    }

    await UsuarioModel.actualizar(id, datos);
    return UsuarioModel.findById(id);
  },

  async eliminar(id, idSolicitante) {
    if (parseInt(id) === parseInt(idSolicitante)) {
      throw httpError(400, 'No puedes eliminar tu propia cuenta');
    }

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      const usuario = await this.obtener(id);

      if (usuario.rol === 'admin') {
        const [rows] = await conn.query(
          'SELECT COUNT(*) as total FROM usuarios WHERE rol = "admin"',
        );
        if (rows[0].total <= 1) {
          throw httpError(400, 'No puedes eliminar al último administrador del sistema');
        }
      }

      const tieneMovs = await UsuarioModel.tieneMovimientos(id);
      if (tieneMovs) {
        throw httpError(409, 'No se puede eliminar: el usuario tiene movimientos registrados');
      }

      await UsuarioModel.eliminar(id);
      await conn.commit();
      return { mensaje: 'Usuario eliminado correctamente' };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },
};

module.exports = UsuarioService;

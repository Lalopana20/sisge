const UbicacionModel  = require('../models/ubicacionModel');
const MovimientoModel = require('../models/movimientoModel');

const httpError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

const DIAS_ALERTA_DEFAULT = 7;

const UbicacionService = {

  // ── Registrar ubicación para un movimiento de SALIDA ─────────────────────
  async crear(datos, id_usuario) {
    const { id_movimiento } = datos;

    // Validar que el movimiento existe y es una SALIDA
    const mov = await MovimientoModel.findById(id_movimiento);
    if (!mov) throw httpError(404, 'Movimiento no encontrado');
    if (mov.tipo !== 'SALIDA') {
      throw httpError(400, 'Solo se puede registrar ubicación para movimientos de SALIDA');
    }
    if (!mov.id_tecnico) {
      throw httpError(400, 'El movimiento no tiene técnico asignado');
    }

    // Verificar que no exista ya una ubicación activa para este movimiento
    const existente = await UbicacionModel.findByMovimiento(id_movimiento);
    if (existente && existente.estado !== 'DEVUELTO') {
      throw httpError(409, 'Ya existe una ubicación activa para este movimiento. Edítala en lugar de crear una nueva.');
    }

    const id = await UbicacionModel.crear({
      ...datos,
      id_producto:      mov.id_producto,
      id_tecnico:       mov.id_tecnico,
      id_reportado_por: id_usuario,
    });

    return UbicacionModel.findById(id);
  },

  // ── Obtener una ubicación ─────────────────────────────────────────────────
  async obtener(id) {
    const ub = await UbicacionModel.findById(id);
    if (!ub) throw httpError(404, 'Ubicación no encontrada');
    return ub;
  },

  // ── Listar con filtros ────────────────────────────────────────────────────
  async listar(filtros) {
    return UbicacionModel.listar(filtros);
  },

  // ── Alertas: ítems fuera del almacén más de N días ────────────────────────
  async alertas(dias) {
    const limite = Number(dias) || DIAS_ALERTA_DEFAULT;
    return UbicacionModel.alertas(limite);
  },

  // ── Conteo de alertas para el dashboard ──────────────────────────────────
  async conteoAlertas(dias) {
    const limite = Number(dias) || DIAS_ALERTA_DEFAULT;
    return UbicacionModel.conteoAlertas(limite);
  },

  // ── Actualizar ubicación ──────────────────────────────────────────────────
  async actualizar(id, datos, id_usuario, rol) {
    const ub = await this.obtener(id);

    // Técnico solo puede editar sus propias ubicaciones
    if (rol === 'operario' && ub.id_tecnico !== id_usuario) {
      throw httpError(403, 'Solo puedes editar ubicaciones de tus propios materiales');
    }
    if (ub.estado === 'DEVUELTO') {
      throw httpError(400, 'No se puede editar una ubicación ya cerrada');
    }

    await UbicacionModel.actualizar(id, datos);
    return UbicacionModel.findById(id);
  },

  // ── Cerrar ubicación (marcar como devuelto) ───────────────────────────────
  async cerrar(id, nota_cierre, id_usuario, rol) {
    const ub = await this.obtener(id);

    if (ub.estado === 'DEVUELTO') {
      throw httpError(400, 'Esta ubicación ya fue cerrada');
    }
    // Técnico solo puede cerrar sus propias ubicaciones
    if (rol === 'operario' && ub.id_tecnico !== id_usuario) {
      throw httpError(403, 'Solo puedes cerrar ubicaciones de tus propios materiales');
    }

    await UbicacionModel.cerrar(id, { id_cerrado_por: id_usuario, nota_cierre });
    return UbicacionModel.findById(id);
  },
};

module.exports = UbicacionService;

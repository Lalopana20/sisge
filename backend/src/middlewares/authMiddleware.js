const jwt = require('jsonwebtoken');
const db = require('../config/db');
const logger = require('../utils/logger');

const authMiddleware = async (req, res, next) => {
  let token = null;
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }

  if (!token) {
    token = req.cookies?.sisge_token;
  }

  if (!token) {
    logger.warn('Auth: token no proporcionado', { path: req.path, method: req.method });
    return res.status(401).json({ error: 'Token no proporcionado' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const tokenHash = require('crypto').createHash('sha256').update(token).digest('hex');
    const [rows] = await db.query(
      'SELECT id FROM sesiones_invalidas WHERE token_hash = ? AND fecha_exp > NOW() LIMIT 1',
      [tokenHash],
    );
    if (rows.length > 0) {
      logger.warn('Auth: token invalidado', { path: req.path });
      return res.status(401).json({ error: 'Token invalidado' });
    }

    req.usuario = decoded;
    next();
  } catch {
    logger.warn('Auth: token inválido/expirado', { path: req.path });
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
};

module.exports = authMiddleware;

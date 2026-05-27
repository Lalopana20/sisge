const rateLimit = require('express-rate-limit');

// Configuración para respetar X-Forwarded-For detrás de proxy (XAMPP)
const proxyConfig = {
  standardHeaders: true,
  legacyHeaders: false,
  // Usar X-Forwarded-For si está disponible (detrás de proxy)
  validate: { xForwardedForHeader: false },
};

/**
 * Rate limiter para login - previene ataques de fuerza bruta
 * Permite 8 intentos cada 15 minutos
 */
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  message: {
    error: 'Demasiados intentos de login. Por favor, intenta de nuevo en 15 minutos.',
  },
  ...proxyConfig,
  handler: (req, res) => {
    res.status(429).json({
      error: 'Demasiados intentos de login',
      mensaje: 'Has excedido el límite de intentos. Por favor, espera 15 minutos antes de intentar nuevamente.',
      reintentar_en: '15 minutos',
    });
  },
});

/**
 * Rate limiter general para API
 * Permite 100 peticiones cada 15 minutos
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    error: 'Demasiadas peticiones. Por favor, intenta más tarde.',
  },
  ...proxyConfig,
});

/**
 * Rate limiter estricto para operaciones sensibles
 * Permite 10 peticiones cada hora
 */
const strictLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: {
    error: 'Límite de operaciones sensibles excedido. Intenta en 1 hora.',
  },
  ...proxyConfig,
});

module.exports = {
  loginLimiter,
  apiLimiter,
  strictLimiter,
};

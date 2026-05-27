const logger = require('./logger');

const logSecurity = (event, details = {}) => {
  logger.info(`[SECURITY] ${event}`, { event, ...details });

  if (process.env.NODE_ENV === 'production') {
    // TODO: Integrar con Sentry, LogRocket, etc.
  }
};

module.exports = logSecurity;

const path = require('path');

let winston;
try {
  winston = require('winston');
} catch {
  // winston no instalado - usar logger simple
}

const logDir = path.join(__dirname, '../../logs');
const fs = require('fs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

const simpleLogger = {
  info: (msg, meta) => {
    const line = `[${new Date().toISOString()}] [INFO] ${msg}${meta ? ' ' + JSON.stringify(meta) : ''}\n`;
    fs.appendFileSync(path.join(logDir, 'combined.log'), line);
  },
  warn: (msg, meta) => {
    const line = `[${new Date().toISOString()}] [WARN] ${msg}${meta ? ' ' + JSON.stringify(meta) : ''}\n`;
    fs.appendFileSync(path.join(logDir, 'combined.log'), line);
  },
  error: (msg, meta) => {
    const line = `[${new Date().toISOString()}] [ERROR] ${msg}${meta ? ' ' + JSON.stringify(meta) : ''}\n`;
    fs.appendFileSync(path.join(logDir, 'error.log'), line);
    fs.appendFileSync(path.join(logDir, 'combined.log'), line);
  },
};

const logger = winston
  ? winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: winston.format.combine(
      winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      winston.format.errors({ stack: true }),
      winston.format.json(),
    ),
    transports: [
      new winston.transports.File({
        filename: path.join(logDir, 'error.log'),
        level: 'error',
        maxsize: 5242880,
        maxFiles: 5,
      }),
      new winston.transports.File({
        filename: path.join(logDir, 'combined.log'),
        maxsize: 5242880,
        maxFiles: 10,
      }),
    ],
  })
  : simpleLogger;

if (winston && process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.printf(({ level, message, timestamp, ...meta }) => {
        const extra = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
        return `${timestamp} [${level}]: ${message}${extra}`;
      }),
    ),
  }));
}

module.exports = logger;

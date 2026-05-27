const mysql = require('mysql2/promise');
const logger = require('../utils/logger');

const pool = mysql.createPool({
  host:     process.env.DB_HOST,
  user:     process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port:     process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit:    10,
  queueLimit:         0,
  connectTimeout:     10000,
  acquireTimeout:     10000,
  timeout:            60000,
  timezone:           '+00:00',
});

pool.on('acquire', () => {
  logger.debug('Conexión MySQL adquirida del pool');
});

pool.on('release', () => {
  logger.debug('Conexión MySQL devuelta al pool');
});

pool.getConnection()
  .then(conn => {
    logger.info('Conectado a MySQL', { database: process.env.DB_NAME });
    conn.release();
  })
  .catch(err => {
    logger.error('Error al conectar a MySQL', { error: err.message });
    process.exit(1);
  });

module.exports = pool;

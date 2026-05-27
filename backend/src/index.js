require('dotenv').config();

try {
  require('./config/env');
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

const app = require('./app');
const logger = require('./utils/logger');

const PORT = process.env.PORT;

app.listen(PORT, () => {
  logger.info(`Servidor SISGE iniciado en puerto ${PORT}`);
});

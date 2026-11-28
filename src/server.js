const config = require('./config');
const app = require('./app');
const { db } = require('./db');

const server = app.listen(config.port, () => {
  console.log(`Сервер запущено: ${config.baseUrl}`);
});

// Перевіряємо базу при старті — щоб одразу бачити проблему в логах
db.one('SELECT version()')
  .then(({ version }) => console.log(`Підключено до бази: ${version.split(',')[0]}`))
  .catch((err) => console.error(`Немає з'єднання з базою: ${err.message}`));

// Коректна зупинка: docker compose down надсилає SIGTERM
function shutdown(signal) {
  console.log(`${signal}: зупиняю сервер`);
  server.close(() => {
    db.$pool.end().finally(() => process.exit(0));
  });
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

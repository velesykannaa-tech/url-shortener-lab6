// Підключення до PostgreSQL через pg-promise.
// Об'єкт db — це пул з'єднань; створюється один раз на весь процес.
const pgp = require('pg-promise')();
const config = require('./config');

// BIGINT (тип колонки clicks) драйвер повертає рядком, бо JS-число
// втрачає точність після 2^53. Лічильник переходів туди не дійде,
// тому перетворюємо його на звичайне число.
pgp.pg.types.setTypeParser(20, (value) => Number.parseInt(value, 10));

const db = pgp({
  ...config.db,
  max: 10, // максимум з'єднань у пулі
});

module.exports = { db, pgp };

// Єдине місце, де читаються змінні середовища.
// У Docker їх задає compose.yaml; при локальному запуску — файл .env (через dotenv).
require('dotenv').config({ quiet: true });

function required(name) {
  const value = process.env[name];
  if (value === undefined || value === '') {
    throw new Error(`Не задано змінну середовища ${name} (див. .env.sample)`);
  }
  return value;
}

const port = Number(process.env.PORT) || 8080;

module.exports = {
  port,
  // Без кінцевого слеша, щоб shortUrl склеювався однаково
  baseUrl: (process.env.BASE_URL || `http://localhost:${port}`).replace(/\/+$/, ''),
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || required('POSTGRES_USER'),
    password: process.env.DB_PASSWORD || required('POSTGRES_PASSWORD'),
    database: process.env.DB_NAME || required('POSTGRES_DB'),
  },
};

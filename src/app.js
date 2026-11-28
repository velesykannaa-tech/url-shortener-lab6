const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yaml');

const healthRouter = require('./routes/health');
const linksRouter = require('./routes/links');
const redirectRouter = require('./routes/redirect');
const { notFoundHandler, errorHandler } = require('./middleware/errors');

// Специфікація читається з того самого openapi.yaml, що лежить у корені репозиторію —
// в коді вона не дублюється.
const openapiDocument = YAML.parse(
  fs.readFileSync(path.join(__dirname, '..', 'openapi.yaml'), 'utf8'),
);

const app = express();
app.disable('x-powered-by');

// Розбирає JSON-тіло лише для Content-Type: application/json.
// strict: true — приймаються тільки об'єкти й масиви; ліміт захищає від великих тіл.
app.use(express.json({ limit: '10kb', strict: true }));

// Порядок важливий: конкретні шляхи реєструються раніше за /:code,
// інакше /health чи /api-docs сприймалися б як короткі коди.
app.use(healthRouter);
app.use('/api/links', linksRouter);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapiDocument, {
  customSiteTitle: 'URL Shortener API',
}));
app.use(redirectRouter);

// Наприкінці: 404 для невідомих шляхів і єдиний обробник помилок
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;

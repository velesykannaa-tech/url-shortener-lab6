const { ApiError } = require('../lib/errors');

function sendError(res, status, code, message, details) {
  const error = { status, code, message };
  if (details && details.length) error.details = details;
  res.status(status).json({ error });
}

// Жоден маршрут не підійшов
function notFoundHandler(req, res) {
  sendError(res, 404, 'NOT_FOUND', `Ресурс ${req.method} ${req.path} не знайдено`);
}

// Єдиний обробник помилок: реєструється останнім і має 4 аргументи.
// Express 5 сам передає сюди помилки з async-маршрутів (відхилені проміси).
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    return sendError(res, err.status, err.code, err.message, err.details);
  }
  // Помилки express.json()
  if (err.type === 'entity.parse.failed') {
    return sendError(res, 400, 'INVALID_JSON', 'Тіло запиту не є коректним JSON');
  }
  if (err.type === 'entity.too.large') {
    return sendError(res, 400, 'VALIDATION_ERROR', 'Тіло запиту завелике', [
      { field: '(body)', message: 'Розмір тіла перевищує 10 КБ' },
    ]);
  }
  // Непередбачена помилка: деталі — лише в лог сервера, клієнту — загальне повідомлення
  console.error(err);
  return sendError(res, 500, 'INTERNAL_ERROR', 'Внутрішня помилка сервера');
}

module.exports = { notFoundHandler, errorHandler };

const { ApiError } = require('../lib/errors');

// Для POST і PATCH тіло приймається лише як application/json.
// Без цієї перевірки express.json() просто пропустив би запит (req.body === undefined),
// і клієнт отримав би незрозуміле «url обов'язковий» замість справжньої причини.
function requireJson(req, res, next) {
  const contentType = (req.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (contentType !== 'application/json') {
    return next(
      new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Очікується Content-Type application/json'),
    );
  }
  return next();
}

module.exports = requireJson;

// Помилка API з HTTP-кодом і машиночитним кодом.
// Будь-який маршрут кидає ApiError, а єдиний обробник помилок (middleware/errors.js)
// перетворює її на відповідь формату Error зі специфікації.
class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const validationError = (details) =>
  new ApiError(400, 'VALIDATION_ERROR', 'Запит містить некоректні дані', details);

const notFound = (code) =>
  new ApiError(404, 'NOT_FOUND', `Посилання з кодом '${code}' не знайдено`);

const aliasTaken = (alias) =>
  new ApiError(409, 'ALIAS_TAKEN', `Alias '${alias}' уже зайнятий`);

module.exports = { ApiError, validationError, notFound, aliasTaken };

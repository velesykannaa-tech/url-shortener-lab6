// Перетворення рядка таблиці (snake_case) на об'єкт Link зі специфікації (camelCase).
// Внутрішній id назовні не віддається — ідентифікатор ресурсу в API це code.
const config = require('../config');

function toLink(row) {
  return {
    code: row.code,
    url: row.url,
    shortUrl: `${config.baseUrl}/${row.code}`,
    isCustom: row.is_custom,
    clicks: row.clicks,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

module.exports = { toLink };

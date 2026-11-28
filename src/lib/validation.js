// Перевірка вхідних даних. Правила відповідають схемам LinkCreate, LinkUpdate,
// Url, Alias і параметрам Limit/Offset з openapi.yaml.
const { validationError } = require('./errors');

const MAX_URL_LENGTH = 2048;
const ALIAS_PATTERN = /^[A-Za-z0-9_-]{3,30}$/;
// Слова, які збігаються зі шляхами самого сервера (порівняння без регістру)
const RESERVED_ALIASES = new Set(['api', 'api-docs', 'health', 'docs']);
const LOOPBACK = /^(127\.\d+\.\d+\.\d+|0\.0\.0\.0|\[::1?\])$/;

/**
 * Перевіряє цільову адресу. Повертає { value } з нормалізованою адресою
 * або { error } з описом проблеми.
 * @param {unknown} value
 * @param {string[]} ownHosts - host:port самого сервісу (заборонено скорочувати)
 */
function checkUrl(value, ownHosts) {
  if (value === undefined || value === null) return { error: "Поле обов'язкове" };
  if (typeof value !== 'string') return { error: 'Поле має бути рядком' };

  const trimmed = value.trim();
  if (trimmed === '') return { error: "Поле обов'язкове" };
  if (trimmed.length > MAX_URL_LENGTH) {
    return { error: `Адреса довша за ${MAX_URL_LENGTH} символів` };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { error: 'Не є коректною абсолютною адресою' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { error: 'Дозволені лише схеми http і https' };
  }
  // Домен має містити крапку (example.com) або бути IPv6-адресою в дужках.
  // Так відсікаються «адреси» на кшталт http://foo, які нікуди не ведуть.
  const host = parsed.hostname;
  if (!host.includes('.') && !host.startsWith('[')) {
    return { error: 'Адреса має містити повне доменне ім\'я або IP' };
  }
  // http://user:pass@bank.com — класичний прийом фішингу
  if (parsed.username || parsed.password) {
    return { error: 'Адреса не може містити логін або пароль' };
  }
  // Посилання на сам сервіс скорочення створює ланцюжки й петлі перенаправлень;
  // loopback-адреси (127.x, [::1], 0.0.0.0) ведуть на машину самого користувача
  if (ownHosts.includes(parsed.host.toLowerCase()) || LOOPBACK.test(host)) {
    return { error: 'Не можна скорочувати адресу самого сервісу або локальну адресу' };
  }

  // URL нормалізує адресу (домен у нижньому регістрі, punycode, '/' в кінці домену),
  // тому однакові адреси, записані по-різному, зберігаються однаково.
  const normalized = parsed.href;
  if (normalized.length > MAX_URL_LENGTH) {
    return { error: `Адреса довша за ${MAX_URL_LENGTH} символів` };
  }
  return { value: normalized };
}

function checkAlias(value) {
  if (typeof value !== 'string') return { error: 'Поле має бути рядком' };
  if (!ALIAS_PATTERN.test(value)) {
    return { error: 'Від 3 до 30 символів: латинські літери, цифри, _ або -' };
  }
  if (RESERVED_ALIASES.has(value.toLowerCase())) {
    return { error: `Alias '${value}' зарезервований сервісом` };
  }
  return { value };
}

// Тіло має бути JSON-об'єктом лише з дозволеними полями.
// Невідомі поля (наприклад, clicks чи code) відхиляються, а не мовчки ігноруються:
// клієнт одразу бачить, що ці значення встановлює лише сервер.
function checkBodyShape(body, allowed) {
  if (body === undefined) body = {};
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw validationError([{ field: '(body)', message: "Тіло запиту має бути JSON-об'єктом" }]);
  }
  return Object.keys(body)
    .filter((key) => !allowed.includes(key))
    .map((key) => ({ field: key, message: 'Невідоме поле або поле, яке не можна змінювати' }));
}

function validateCreate(body, ownHosts) {
  const details = checkBodyShape(body, ['url', 'alias']);
  const data = body || {};

  const url = checkUrl(data.url, ownHosts);
  if (url.error) details.push({ field: 'url', message: url.error });

  let alias;
  if (data.alias !== undefined) {
    alias = checkAlias(data.alias);
    if (alias.error) details.push({ field: 'alias', message: alias.error });
  }

  if (details.length) throw validationError(details);
  return { url: url.value, alias: alias ? alias.value : undefined };
}

function validateUpdate(body, ownHosts) {
  const details = checkBodyShape(body, ['url']);
  const url = checkUrl((body || {}).url, ownHosts);
  if (url.error) details.push({ field: 'url', message: url.error });

  if (details.length) throw validationError(details);
  return { url: url.value };
}

function parseIntParam(raw, name, { min, max, fallback }, details) {
  if (raw === undefined) return fallback;
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) {
    details.push({ field: name, message: 'Має бути цілим невід\'ємним числом' });
    return fallback;
  }
  const value = Number(raw);
  if (value < min || (max !== undefined && value > max)) {
    const range = max !== undefined ? `від ${min} до ${max}` : `не менше ${min}`;
    details.push({ field: name, message: `Має бути ${range}` });
  }
  return value;
}

function validatePagination(query) {
  const details = [];
  const limit = parseIntParam(query.limit, 'limit', { min: 1, max: 100, fallback: 20 }, details);
  const offset = parseIntParam(query.offset, 'offset', { min: 0, fallback: 0 }, details);
  if (details.length) throw validationError(details);
  return { limit, offset };
}

module.exports = { validateCreate, validateUpdate, validatePagination, RESERVED_ALIASES };

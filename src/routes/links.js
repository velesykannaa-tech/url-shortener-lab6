// REST API для керування посиланнями: /api/links
const { Router } = require('express');
const config = require('../config');
const repo = require('../repositories/links');
const { toLink } = require('../lib/present');
const { generateCode } = require('../lib/codegen');
const { notFound, aliasTaken } = require('../lib/errors');
const { validateCreate, validateUpdate, validatePagination } = require('../lib/validation');
const requireJson = require('../middleware/requireJson');

const router = Router();
const MAX_CODE_ATTEMPTS = 5;

// host:port, під якими доступний сам сервіс — на них не можна створити посилання
function ownHosts(req) {
  const hosts = [new URL(config.baseUrl).host.toLowerCase()];
  if (req.get('host')) hosts.push(req.get('host').toLowerCase());
  return hosts;
}

async function insertWithGeneratedCode(url) {
  for (let attempt = 1; attempt <= MAX_CODE_ATTEMPTS; attempt += 1) {
    const row = await repo.insert({ code: generateCode(), url, isCustom: false });
    if (row) return row;
    // Згенерований код уже зайнятий — пробуємо інший
  }
  throw new Error(`Не вдалося згенерувати унікальний код за ${MAX_CODE_ATTEMPTS} спроб`);
}

// POST /api/links — створити посилання
router.post('/', requireJson, async (req, res) => {
  const { url, alias } = validateCreate(req.body, ownHosts(req));

  let row;
  if (alias) {
    row = await repo.insert({ code: alias, url, isCustom: true });
    if (!row) throw aliasTaken(alias);
  } else {
    // Повторне скорочення тієї самої адреси повертає наявне посилання
    const existing = await repo.findGeneratedByUrl(url);
    if (existing) return res.status(200).json(toLink(existing));
    row = await insertWithGeneratedCode(url);
  }

  return res
    .status(201)
    .location(`/api/links/${encodeURIComponent(row.code)}`)
    .json(toLink(row));
});

// GET /api/links — перелік посилань
router.get('/', async (req, res) => {
  const { limit, offset } = validatePagination(req.query);
  const { items, total } = await repo.list({ limit, offset });
  res.json({ items: items.map(toLink), total, limit, offset });
});

// GET /api/links/:code — інформація про посилання (без підрахунку переходу)
router.get('/:code', async (req, res) => {
  const row = await repo.findByCode(req.params.code);
  if (!row) throw notFound(req.params.code);
  res.json(toLink(row));
});

// PATCH /api/links/:code — змінити цільову адресу
router.patch('/:code', requireJson, async (req, res) => {
  const { url } = validateUpdate(req.body, ownHosts(req));
  const row = await repo.updateUrl(req.params.code, url);
  if (!row) throw notFound(req.params.code);
  res.json(toLink(row));
});

// DELETE /api/links/:code — видалити посилання
router.delete('/:code', async (req, res) => {
  const deleted = await repo.remove(req.params.code);
  if (!deleted) throw notFound(req.params.code);
  res.status(204).end();
});

module.exports = router;

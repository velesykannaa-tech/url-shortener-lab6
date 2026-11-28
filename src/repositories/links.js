// Усі SQL-запити до таблиці links. Значення передаються лише як параметри
// ($1, ${name}) — pg-promise екранує їх, тож SQL-ін'єкція неможлива.
const { db } = require('../db');

const COLUMNS = 'code, url, is_custom, clicks, created_at, updated_at';

function findByCode(code) {
  return db.oneOrNone(`SELECT ${COLUMNS} FROM links WHERE code = $1`, [code]);
}

// Наявне згенероване (не alias) посилання на ту саму адресу
function findGeneratedByUrl(url) {
  return db.oneOrNone(
    `SELECT ${COLUMNS} FROM links
      WHERE url = $1 AND is_custom = FALSE
      ORDER BY created_at
      LIMIT 1`,
    [url],
  );
}

// Повертає створений рядок або null, якщо такий code уже є.
// ON CONFLICT DO NOTHING перевіряє унікальність атомарно в самій базі —
// без гонки «перевірив, що вільно → а хтось встиг вставити».
function insert({ code, url, isCustom }) {
  return db.oneOrNone(
    `INSERT INTO links (code, url, is_custom)
     VALUES ($[code], $[url], $[isCustom])
     ON CONFLICT (code) DO NOTHING
     RETURNING ${COLUMNS}`,
    { code, url, isCustom },
  );
}

function list({ limit, offset }) {
  return db.task(async (t) => {
    const items = await t.any(
      `SELECT ${COLUMNS} FROM links
        ORDER BY created_at DESC, id DESC
        LIMIT $1 OFFSET $2`,
      [limit, offset],
    );
    const { total } = await t.one('SELECT count(*)::int AS total FROM links');
    return { items, total };
  });
}

function updateUrl(code, url) {
  return db.oneOrNone(
    `UPDATE links SET url = $2, updated_at = now()
      WHERE code = $1
      RETURNING ${COLUMNS}`,
    [code, url],
  );
}

// true — якщо рядок був і його видалено
async function remove(code) {
  const result = await db.result('DELETE FROM links WHERE code = $1', [code]);
  return result.rowCount > 0;
}

// Атомарне збільшення лічильника: clicks = clicks + 1 виконується в базі,
// тому одночасні переходи не губляться (на відміну від «прочитати → +1 → записати»).
async function registerClick(code) {
  const row = await db.oneOrNone(
    'UPDATE links SET clicks = clicks + 1 WHERE code = $1 RETURNING url',
    [code],
  );
  return row ? row.url : null;
}

module.exports = {
  findByCode,
  findGeneratedByUrl,
  insert,
  list,
  updateUrl,
  remove,
  registerClick,
};

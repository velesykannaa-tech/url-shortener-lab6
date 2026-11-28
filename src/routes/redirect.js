// Перехід за коротким посиланням: GET /:code
const { Router } = require('express');
const repo = require('../repositories/links');
const { notFound } = require('../lib/errors');

const router = Router();

router.get('/:code', async (req, res) => {
  const { code } = req.params;

  // Express обслуговує HEAD тим самим маршрутом, що й GET.
  // HEAD лише перевіряє посилання (так роблять боти й прев'ю месенджерів) —
  // його не рахуємо як перехід.
  let url;
  if (req.method === 'HEAD') {
    const row = await repo.findByCode(code);
    url = row && row.url;
  } else {
    url = await repo.registerClick(code);
  }
  if (!url) throw notFound(code);

  // 302 + no-store: браузер не кешує перенаправлення, тож кожен перехід
  // доходить до сервера (підрахунок), а зміна цільової адреси діє одразу.
  res.set('Cache-Control', 'private, no-store');
  res.redirect(302, url);
});

module.exports = router;

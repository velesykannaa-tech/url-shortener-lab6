const { Router } = require('express');
const { db } = require('../db');

const router = Router();

// Перевірка стану: сервер живий і база відповідає на запит.
router.get('/health', async (req, res) => {
  try {
    await db.one('SELECT 1 AS ok');
    res.json({ status: 'ok', database: 'up' });
  } catch (err) {
    // Сервер працює, але без бази обслуговувати запити не може
    res.status(503).json({ status: 'error', database: 'down' });
  }
});

module.exports = router;

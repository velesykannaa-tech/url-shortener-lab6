// Генерація короткого коду.
// 7 символів з алфавіту base62 дають 62^7 ≈ 3,5 трлн варіантів —
// ймовірність збігу мізерна, але її все одно обробляє повторна спроба (див. routes/links.js).
const { randomInt } = require('node:crypto');

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const CODE_LENGTH = 7;

function generateCode(length = CODE_LENGTH) {
  let code = '';
  for (let i = 0; i < length; i += 1) {
    // crypto.randomInt — криптостійкий генератор: коди неможливо передбачити
    // і перебрати чужі посилання за порядком (на відміну від 1, 2, 3...)
    code += ALPHABET[randomInt(ALPHABET.length)];
  }
  return code;
}

module.exports = { generateCode, CODE_LENGTH };

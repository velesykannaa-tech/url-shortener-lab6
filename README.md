# URL Shortener — сервіс скорочення посилань

Лабораторна робота №6 з веб-програмування. Express.js 5 + PostgreSQL + Docker,
API спроєктоване за підходом **design-first** і описане в [`openapi.yaml`](openapi.yaml).

## Запуск з нуля

Потрібні Git і Docker (Docker Desktop або Docker Engine з Compose v2).

```bash
git clone https://github.com/velesykannaa-tech/url-shortener-lab6.git url-shortener
cd url-shortener
cp .env.sample .env        # Windows PowerShell: Copy-Item .env.sample .env
# відкрийте .env і задайте власний POSTGRES_PASSWORD
docker compose up -d --build
```

Після запуску:

| Адреса | Що там |
|---|---|
| http://localhost:8080/api-docs | Swagger UI — інтерактивна документація |
| http://localhost:8080/health | Перевірка стану сервера і бази |
| http://localhost:8080/api/links | REST API |
| http://localhost:8080/{code} | Перехід за коротким посиланням |

Зупинка: `docker compose down` (дані зберігаються в томі `pgdata`).
Повне очищення разом із базою: `docker compose down --volumes`.

## Приклад

```bash
curl -X POST http://localhost:8080/api/links \
  -H "Content-Type: application/json" \
  -d '{"url":"https://expressjs.com/en/guide/routing.html"}'
# → 201 {"code":"QGTp1Vi","shortUrl":"http://localhost:8080/QGTp1Vi", ...}

curl -i http://localhost:8080/QGTp1Vi
# → 302 Location: https://expressjs.com/en/guide/routing.html
```

## API

| Метод | Шлях | Дія | Коди |
|---|---|---|---|
| POST | `/api/links` | Створити посилання (`url`, необов'язковий `alias`) | 201, 200, 400, 409, 415 |
| GET | `/api/links?limit&offset` | Перелік посилань | 200, 400 |
| GET | `/api/links/{code}` | Інформація про посилання | 200, 404 |
| PATCH | `/api/links/{code}` | Змінити цільову адресу | 200, 400, 404, 415 |
| DELETE | `/api/links/{code}` | Видалити посилання | 204, 404 |
| GET | `/{code}` | Перехід (+1 до лічильника) | 302, 404 |
| GET | `/health` | Стан сервера і бази | 200, 503 |

Повний контракт — у [`openapi.yaml`](openapi.yaml). Перевірка специфікації:

```bash
npm install
npm run lint:api
```

## Запуск сервера без Docker (для розробки)

Потрібен Node.js ≥ 20 і запущений PostgreSQL зі створеною таблицею з `db/init.sql`.
У `.env` розкоментуйте `DB_HOST` / `DB_PORT`, потім:

```bash
npm install
npm run dev
```

## Структура

```
├── compose.yaml            # сервіси app і db, том pgdata
├── Dockerfile              # образ сервера
├── db/init.sql             # створення таблиці links (лише при першому запуску тому)
├── openapi.yaml            # специфікація API — єдине джерело правди
├── test.txt                # curl-команди з тестування у Swagger UI
└── src/
    ├── server.js           # запуск HTTP-сервера, коректна зупинка
    ├── app.js              # Express: middleware, маршрути, Swagger UI
    ├── config.js           # змінні середовища
    ├── db.js               # пул з'єднань pg-promise
    ├── routes/             # health, links (CRUD), redirect
    ├── repositories/       # SQL-запити до таблиці links
    ├── middleware/         # перевірка Content-Type, обробник помилок
    └── lib/                # валідація, генерація кодів, формат відповіді, помилки
```

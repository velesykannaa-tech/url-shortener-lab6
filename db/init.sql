-- Скрипт ініціалізації бази сервісу скорочення посилань.
-- Виконується образом postgres лише один раз — коли том із даними порожній.

CREATE TABLE IF NOT EXISTS links (
    id          BIGSERIAL    PRIMARY KEY,
    -- Короткий код: або згенерований (7 символів base62), або alias користувача.
    -- Регістр має значення: aB3xK9 і ab3xk9 — різні коди.
    code        VARCHAR(30)  NOT NULL UNIQUE
                CHECK (code ~ '^[A-Za-z0-9_-]{3,30}$'),
    -- Оригінальна адреса. Обмеження довжини дублює перевірку в коді
    -- як останній рубіж захисту.
    url         TEXT         NOT NULL
                CHECK (char_length(url) BETWEEN 1 AND 2048),
    -- Чи код задав користувач (alias), чи згенерував сервер
    is_custom   BOOLEAN      NOT NULL DEFAULT FALSE,
    clicks      BIGINT       NOT NULL DEFAULT 0 CHECK (clicks >= 0),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Пошук уже існуючого згенерованого посилання на ту саму адресу
-- (повторне скорочення без alias повертає наявне посилання).
CREATE INDEX IF NOT EXISTS links_url_generated_idx
    ON links (url) WHERE is_custom = FALSE;

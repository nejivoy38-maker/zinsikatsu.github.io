# zinsikatsu.ru — v2

Одностраничный сайт: разработка сайтов, калькуляторов и Telegram-ботов.
Статический, zero-deps (без CDN и внешних запросов, кроме Telegram/VK-ссылок).

## Публикация
GitHub Pages: push в `main` → деплой автоматический (~1–2 мин).
Файл `.nojekyll` обязателен — отключает Jekyll-обработку.

## Структура
- `index.html` — единственная страница (интро, лаборатория, конфигуратор, FAQ)
- `style.css`, `app.js` — все стили и логика (без сборки)
- `404.html` — страница ошибки
- `fonts/` — 18 woff2 (Unbounded, Manrope, JetBrains Mono, Cormorant)
- `img/` — слайдер «до/после» (3 ниши)
- `icons/` + `manifest.json` + `favicon.ico` — PWA-манифест
- `og-cover.jpg` — обложка соцсетей 1200×630
- `robots.txt`, `sitemap.xml` — SEO
- `google*.html`, `yandex_*.html` — верификация вебмастеров (не удалять)

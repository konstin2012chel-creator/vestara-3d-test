# Журнал решений

_Дата — решение — причина — кто принял._

- 2026-12-03 — sw.js: в SHELL добавлены army.js, newsimg.js, portraits.js; CACHE vestara-v2 → vestara-v3 — модули подключены в index.html, но не кэшировались для офлайна — pwa-engineer.

- 2026-12-03 — Исправлена XSS в renderLog (changes/effects из ответа ИИ); добавлен tests/renderlog-xss.test.js; отчёт docs/qa/security-audit-2026-12-03.md — auth-security-engineer.

- 2026-12-03 — Завершён проход по innerHTML: экранирование в панелях правительства/планов/легенде/подсказках Leaflet, id пира в дипломатии, даты; ссылка портретов только https; добавлен tests/innerhtml-audit.test.js; отчёт docs/qa/security-audit-2026-12-03.md обновлён — auth-security-engineer.

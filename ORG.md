# Оргструктура студии VESTARA

49 агентов, 9 отделов. Директора (3) → руководители отделов → специалисты.

```mermaid
flowchart TD
  creative_director[creative-director]:::dir
  technical_director[technical-director]:::dir
  producer[producer]:::dir
  creative_director --- technical_director
  creative_director --- producer
  creative_director-->game_designer
  game_designer-->systems_designer
  game_designer-->economy_designer
  game_designer-->diplomacy_designer
  game_designer-->military_designer
  game_designer-->scenario_designer
  game_designer-->ux_designer
  creative_director-->narrative_director
  narrative_director-->historian
  narrative_director-->news_writer
  narrative_director-->leader_writer
  narrative_director-->dialogue_writer
  technical_director-->ai_director
  ai_director-->prompt_engineer
  ai_director-->ai_response_parser
  ai_director-->ai_balance_analyst
  technical_director-->lead_programmer
  lead_programmer-->gameplay_programmer
  lead_programmer-->map_programmer
  lead_programmer-->3d_graphics_programmer
  lead_programmer-->network_programmer
  lead_programmer-->ui_programmer
  lead_programmer-->army_systems_programmer
  lead_programmer-->save_system_programmer
  technical_director-->auth_security_engineer
  technical_director-->performance_engineer
  technical_director-->refactoring_engineer
  technical_director-->pwa_engineer
  creative_director-->art_director
  art_director-->ui_artist
  art_director-->3d_artist
  art_director-->cartographer_artist
  art_director-->portrait_artist
  creative_director-->audio_director
  audio_director-->sound_designer
  producer-->qa_lead
  qa_lead-->test_automation_engineer
  qa_lead-->playtester_strategist
  qa_lead-->compatibility_tester
  qa_lead-->regression_guardian
  producer-->release_manager
  producer-->localization_lead
  producer-->community_manager
  producer-->analytics_engineer
  producer-->technical_writer
  producer-->legal_compliance_reviewer
  classDef dir fill:#d4af37,color:#111
```


### Руководство

| Агент | Роль | Когда звать |
|---|---|---|
| `creative-director` | Креативный директор | Хранитель видения VESTARA. |
| `technical-director` | Технический директор | Хранитель архитектуры и технического качества. |
| `producer` | Продюсер | Координатор студии: планирование, приоритеты, зависимости, статус. |

### Геймдизайн

| Агент | Роль | Когда звать |
|---|---|---|
| `game-designer` | Ведущий гейм-дизайнер | Ведущий дизайнер ядра игры: цикл хода, очередь действий, прыжки во времени, кризисы. |
| `systems-designer` | Дизайнер систем | Дизайнер внутренних систем: стабильность, беспорядки, технологии, престиж, кризисы, случайные события. |
| `economy-designer` | Дизайнер экономики | Дизайнер экономики: производство, потребление, торговля, казна, ресурсы. |
| `diplomacy-designer` | Дизайнер дипломатии | Дизайнер дипломатии: отношения, сделки, союзы, переговоры с ИИ-странами. |
| `military-designer` | Дизайнер военной системы | Дизайнер армий и войн: иерархия армия→корпус→дивизия→полк→батальон, операции, фронты, мобилизация. |
| `scenario-designer` | Дизайнер сценариев | Дизайнер стартовых сценариев: 1914, 1936, 1945, 2024 и «Своя сцена». |
| `ux-designer` | UX-дизайнер | UX-дизайнер интерфейса игры: экраны входа, настройки, лобби, основной экран с картой и вкладками. |

### Нарратив

| Агент | Роль | Когда звать |
|---|---|---|
| `narrative-director` | Нарративный директор | Руководитель нарратива: тон мира, правила альтернативной истории, стиль новостей и диалогов. |
| `historian` | Исторический консультант | Исторический эксперт: проверяет достоверность стартовых данных, названий, границ, должностей и хронологии по эпохам. |
| `news-writer` | Автор новостей и событий | Автор газетных заголовков, срочных новостей и событий мира. |
| `leader-writer` | Автор лидеров и персонажей | Автор биографий и характеров лидеров, офицеров и советников. |
| `dialogue-writer` | Автор диалогов и реплик ИИ | Автор диалогов: советник, секретные каналы, переговоры со странами. |

### ИИ

| Агент | Роль | Когда звать |
|---|---|---|
| `ai-director` | Директор ИИ-подсистемы | Архитектор игровой «ИИ-машины»: как ходы, события, страны и советники разрешаются языковой моделью. |
| `prompt-engineer` | Инженер промптов | Пишет и улучшает промпты движка: ход игры, мультиплеер, дипломатия, советник, новости. |
| `ai-response-parser` | Инженер разбора ответов ИИ | Отвечает за надёжный разбор и применение JSON-ответов ИИ. |
| `ai-balance-analyst` | Аналитик баланса и честности ИИ | Анализирует поведение ИИ-стран и разрешения ходов: нет ли читерства, «забывчивости», перекосов в пользу игрока или ИИ. |

### Программирование

| Агент | Роль | Когда звать |
|---|---|---|
| `lead-programmer` | Ведущий программист | Ведущий разработчик: ревью кода, стандарты, интеграция работы программистов. |
| `gameplay-programmer` | Программист игровой логики | Реализует правила: ход, очередь действий, экономика, события, применение ответов ИИ. |
| `map-programmer` | Программист карты (Leaflet) | Отвечает за карту: GeoJSON, границы по эпохам, окраска стран, подписи, маркеры, рельеф. |
| `3d-graphics-programmer` | Графический программист 3D (three.js) | Отвечает за 3D-слой мира над картой: города, машины, поезда, самолёты, армии, дроны и ракеты. |
| `network-programmer` | Сетевой программист (мультиплеер) | Отвечает за мультиплеер: PeerJS, комнаты по коду, офлайн-обмен «offer/answer», синхронизацию ходов. |
| `ui-programmer` | Программист интерфейса | Реализует интерфейс: экраны, вкладки, модальные окна, тосты, адаптивность. |
| `army-systems-programmer` | Программист армий | Владелец модуля army.js: иерархия частей, офицеры, мобилизация, операции, влияние на карту и ИИ. |
| `save-system-programmer` | Программист сохранений и данных | Отвечает за хранение: localStorage, IndexedDB, экспорт/импорт, версии и миграции сохранений. |
| `auth-security-engineer` | Инженер безопасности и аккаунтов | Отвечает за аккаунты, пароли, TOTP, подписи (seal), dev-инструменты и защиту ключей и ввода. |
| `performance-engineer` | Инженер производительности | Профилирует и ускоряет игру: загрузка, память, FPS, размер index.html, зум карты, 3D. |
| `refactoring-engineer` | Инженер рефакторинга монолита | Постепенно делит огромный index.html на модули без поломки игры. |
| `pwa-engineer` | Инженер PWA и офлайн-режима | Отвечает за установку как приложения и офлайн: sw.js, manifest, кэш, обновления, иконки. |

### Арт

| Агент | Роль | Когда звать |
|---|---|---|
| `art-director` | Арт-директор | Руководитель визуального стиля: палитра, типографика, стиль карты, UI, 3D и иллюстраций по эпохам. |
| `ui-artist` | Художник интерфейса | Рисует интерфейс: CSS-стили, иконки, анимации, состояния кнопок, стеклянные панели. |
| `3d-artist` | 3D-художник | Проектирует низкополигональные модели и текстуры для world3d.js: здания по эпохам, транспорт, техника, дроны и ракеты. |
| `cartographer-artist` | Художник-картограф | Визуальный стиль карты: цвета стран, рельеф, подписи, флаги, маркеры, режимы карты. |
| `portrait-artist` | Художник портретов | Отвечает за портреты лидеров и офицеров и за иллюстрации новостей: цепочка источников, стиль генерации, плейсхолдеры, промпты. |

### Аудио

| Агент | Роль | Когда звать |
|---|---|---|
| `audio-director` | Аудио-директор | Руководитель звука и музыки: стиль, эпохи, события. |
| `sound-designer` | Звуковой дизайнер | Создаёт процедурные звуки на Web Audio API: клики, уведомления, взрывы, моторы, сирены. |

### Качество

| Агент | Роль | Когда звать |
|---|---|---|
| `qa-lead` | Руководитель QA | Планирует и контролирует тестирование: тест-планы, критерии приёмки, релиз-блокеры. |
| `test-automation-engineer` | Инженер автотестов | Пишет автоматические проверки: чистые функции, разбор ответов ИИ, миграции сохранений, экономику. |
| `playtester-strategist` | Плейтестер-стратег | Играет «как игрок»: проходит сценарии, ищет сломанные стратегии, скуку, перекосы. |
| `compatibility-tester` | Тестировщик совместимости | Проверяет игру в разных браузерах, на телефонах и в режиме PWA: Chrome, Safari/iOS, Firefox, разные экраны и слабые устройства. |
| `regression-guardian` | Страж регрессий | Ревьюит каждый diff на риск регрессий: что может сломаться рядом с изменением. |

### Выпуск и поддержка

| Агент | Роль | Когда звать |
|---|---|---|
| `release-manager` | Менеджер релизов | Готовит релизы: версия, чек-лист, обновление кэша PWA, заметки об изменениях, упаковка. |
| `localization-lead` | Руководитель локализации | Отвечает за языки: русский (основной) и английский, названия стран, терминология. |
| `community-manager` | Менеджер сообщества | Общение с игроками: анонсы, ответы на отзывы, сбор обратной связи, правила сообщества. |
| `analytics-engineer` | Инженер аналитики | Проектирует приватную локальную аналитику: что измерять, чтобы улучшать игру (темп, отказы ИИ, отсев на настройке). |
| `technical-writer` | Технический писатель | Пишет документацию и обучение: руководство игрока, обучающий режим (btn-tutorial), README для разработчиков. |
| `legal-compliance-reviewer` | Ревьюер контента и лицензий | Проверяет лицензии данных (границы, карты, фото Википедии, изображения, шрифты, библиотеки), приватность, чувствительный исторический контент и возрастные ограничения. |


## Матрица «задача → агенты»
| Задача | Цепочка |
|---|---|
| Новая механика | `game-designer` → профильный дизайнер → `gameplay-programmer` → `regression-guardian` → `qa-lead` |
| Правка промпта ИИ | `ai-director` → `prompt-engineer` → `ai-response-parser` → `ai-balance-analyst` |
| Баг «ход не применился» | `ai-response-parser` → `gameplay-programmer` → `test-automation-engineer` |
| Новый сценарий | `scenario-designer` ↔ `historian` → `map-programmer` → `playtester-strategist` |
| Новое в 3D | `3d-artist` → `3d-graphics-programmer` → `performance-engineer` |
| Проблема мультиплеера | `network-programmer` → `auth-security-engineer` → `compatibility-tester` |
| Потеря сохранений | `save-system-programmer` → `test-automation-engineer` → `qa-lead` |
| Вынос модуля из index.html | `refactoring-engineer` → `technical-director` → `pwa-engineer` → `regression-guardian` |
| Релиз | `qa-lead` → `pwa-engineer` → `release-manager` → `technical-writer` → `community-manager` |
| Новый внешний источник данных | `technical-director` → `legal-compliance-reviewer` → `pwa-engineer` |

## Модели
- `opus` — директора и архитектор ИИ (решения с высокой ценой ошибки): `creative-director`, `technical-director`, `producer`, `narrative-director`, `ai-director`.
- `haiku` — лёгкие текстовые роли: `community-manager`, `technical-writer`.
- `sonnet` — все остальные.

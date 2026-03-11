# 90s Match — пошаговый implementation plan для Claude Code

> **Status:** Phases 0-5 complete, Phase 8 (Bot) complete, background jobs + Redis done. Next: Phase 6 (Game Core + Phaser game scene).

## Как работать с этим планом

Нужно идти строго по этапам, не перепрыгивая через фундаментальные блоки.
На каждом этапе Claude Code должен:

1. выполнить только текущую задачу;
2. не ломать уже созданную структуру;
3. создать минимально достаточный результат;
4. обновить README или краткую документацию по изменённым частям;
5. в конце этапа перечислить созданные файлы и что именно готово.

Если на каком-то этапе не хватает данных, Claude Code должен:
- использовать уже согласованную архитектуру;
- не придумывать лишние фичи;
- не внедрять React для игрового поля;
- не упрощать backend до временной заглушки, если этап требует реальную основу.

## Общие правила для Claude Code

### Правило 1. Не делать всё сразу
Работать только в рамках текущего этапа.

### Правило 2. Не смешивать слои
Нельзя смешивать:
- Telegram SDK;
- Phaser rendering;
- игровую логику;
- backend DTO;
- bot logic.

### Правило 3. Сохранять расширяемость
Все решения должны быть пригодны для дальнейшего добавления:
- leaderboard;
- anti-cheat;
- новых режимов;
- live ops;
- аналитики.

### Правило 4. Код должен быть production-oriented
Никаких «потом перепишем». Даже MVP нужно делать аккуратно.

### Правило 5. После каждого этапа нужен отчёт
В конце каждого этапа Claude Code должен написать:
- что сделано;
- какие файлы созданы или изменены;
- как это запускать;
- что осталось на следующий этап.

## Этап 0 — Preflight и bootstrap plan

### Цель
Сначала Claude Code должен проанализировать задачу и подготовить план структуры проекта до генерации кода.

### Команда для Claude Code

```text
Прочитай архитектурную документацию проекта 90s Match и подготовь preflight summary перед началом разработки.

Что нужно сделать:
1. Кратко перескажи целевую архитектуру проекта.
2. Предложи итоговую структуру pnpm monorepo.
3. Перечисли все приложения и пакеты, которые будут созданы.
4. Укажи, какие технологии и библиотеки будут использоваться в каждом приложении.
5. Укажи порядок реализации по этапам.
6. Ничего пока не создавай и не редактируй.
7. Не пиши код.
8. Верни только план и список будущих файлов верхнего уровня.
```

### Ожидаемый результат
- Claude Code понял задачу;
- согласована структура монорепозитория;
- можно переходить к созданию проекта.

## Этап 1 — Monorepo bootstrap

### Цель
Создать каркас монорепозитория.

### Команда для Claude Code

```text
Создай базовый pnpm monorepo для проекта 90s Match.

Нужно:
1. Создать workspace с папками:
   - apps/web
   - apps/api
   - apps/bot
   - packages/game-core
   - packages/shared
   - packages/ui-contracts
2. Настроить корневой package.json.
3. Создать pnpm-workspace.yaml.
4. Настроить базовую иерархию tsconfig.
5. Добавить общие настройки ESLint и Prettier.
6. Добавить .gitignore.
7. Добавить README.md в корень проекта с описанием структуры.
8. Пока не реализовывать бизнес-логику.
9. Пока не подключать Phaser, Fastify и Telegram SDK глубоко — только каркас и зависимости верхнего уровня.
10. В конце перечисли созданные файлы.
```

### Что проверить после этапа
- есть монорепозиторий;
- `pnpm install` проходит;
- структура не хаотичная;
- есть единая база для следующих шагов.

## Этап 2 — Backend skeleton

### Цель
Поднять базовую серверную основу.

### Команда для Claude Code

```text
Реализуй skeleton backend приложения в apps/api.

Нужно:
1. Использовать TypeScript + Fastify.
2. Создать структуру модулей:
   - auth
   - users
   - game-sessions
   - leaderboards
   - telemetry
   - health
3. Подключить Prisma.
4. Подключить PostgreSQL конфигурацию через env.
5. Подключить Redis конфигурацию через env.
6. Подключить Pino logger.
7. Сделать базовый app bootstrap и register plugins.
8. Сделать health endpoints:
   - GET /health/live
   - GET /health/ready
9. Добавить .env.example для API.
10. Добавить README для apps/api с инструкцией запуска.
11. Пока не делать полную бизнес-логику модулей.
12. Не делать временные костыли в стиле одного огромного app.ts.
```

### Ожидаемый результат
- API поднимается;
- health endpoints работают;
- база для auth и game endpoints готова.

## Этап 3 — Prisma schema и database foundation

### Цель
Создать реальную основу данных.

### Команда для Claude Code

```text
Добавь полноценную базовую схему Prisma для проекта 90s Match.

Нужно:
1. Создать Prisma schema для сущностей:
   - User
   - AuthSession
   - GameSession
   - ScoreSubmission
   - LeaderboardEntry
   - TelemetryEvent
2. Добавить корректные связи между сущностями.
3. Добавить индексы для ключевых полей.
4. Подготовить первую migration.
5. Добавить seed scaffold, если это уместно.
6. Обновить README apps/api с разделом database setup.
7. Ничего не упрощать до одной таблицы scores.
8. Не делать пока бизнес-сервисы — только data model и подключение.
```

### Ожидаемый результат
- схема БД соответствует архитектуре;
- migrations можно прогнать;
- проект готов к auth flow.

## Этап 4 — Telegram auth backend

### Цель
Сделать серверную авторизацию через Telegram Mini App init data.

### Команда для Claude Code

```text
Реализуй backend авторизацию через Telegram Mini App init data.

Нужно:
1. Использовать @tma.js/init-data-node для валидации init data.
2. Реализовать endpoint POST /v1/auth/telegram.
3. Принять initDataRaw, platform, appVersion.
4. Провалидировать init data на backend.
5. Создать или обновить local user в базе.
6. Создать AuthSession.
7. Выдать access token.
8. Вернуть профиль игрока и feature flags.
9. Добавить Zod-схемы для request/response.
10. Добавить unit/integration tests на auth flow.
11. Добавить doc в apps/api README по auth flow.
12. Не валидировать Telegram auth на frontend.
```

### Ожидаемый результат
- backend умеет доверенно аутентифицировать игрока;
- появляется реальный user/session flow.

## Этап 5 — Frontend skeleton

### Цель
Создать каркас web-приложения под Telegram Mini App и Phaser.

### Команда для Claude Code

```text
Создай skeleton frontend приложения apps/web для 90s Match.

Нужно:
1. Использовать Vite + TypeScript.
2. Подключить Phaser 3.
3. Подготовить структуру папок:
   - app/bootstrap
   - telegram
   - game/scenes
   - game/ui
   - services/api
   - store
   - types
4. Создать точку входа main.ts.
5. Настроить bootstrap приложения без полноценной логики игры.
6. Подготовить базовую Phaser инициализацию.
7. Добавить .env.example для web.
8. Добавить README apps/web с инструкцией запуска.
9. Пока не делать игровую механику.
10. Пока не делать React.
```

### Ожидаемый результат
- web-приложение стартует;
- Phaser инициализируется;
- есть правильная структура проекта.

## Этап 6 — Telegram Mini App adapter

### Цель
Подключить Telegram Mini Apps SDK корректно и изолированно.

### Команда для Claude Code

```text
Реализуй изолированный слой интеграции Telegram Mini App в apps/web.

Нужно:
1. Подключить @tma.js/sdk.
2. Сделать отдельные модули:
   - init
   - launch params
   - theme
   - viewport
   - back button
   - swipe behavior
   - haptics
3. Реализовать bootstrap Telegram окружения.
4. Сохранять launch params сразу при старте.
5. Поддержать mock/dev режим для локальной разработки.
6. Подготовить typed facade над Telegram SDK.
7. Не смешивать Telegram-логику с Phaser сценами.
8. Добавить краткую документацию по dev и Telegram mode.
```

### Ожидаемый результат
- Telegram слой существует отдельно;
- web app можно запускать и локально, и как Mini App;
- нет хаоса в интеграции.

## Этап 7 — Frontend auth bootstrap

### Цель
Связать фронтенд с backend auth flow.

### Команда для Claude Code

```text
Реализуй auth bootstrap на frontend для 90s Match.

Нужно:
1. Получать initDataRaw из Telegram adapter.
2. Отправлять его в POST /v1/auth/telegram.
3. Сохранять access token.
4. Создать typed api client.
5. Создать store для player session.
6. После успешной авторизации загружать профиль игрока.
7. Подготовить graceful fallback для dev режима.
8. Не смешивать auth bootstrap с GameScene.
9. Добавить краткий flow diagram в README apps/web.
```

### Ожидаемый результат
- frontend реально логинится через Telegram auth flow;
- есть player session;
- можно строить игровые API поверх этого.

## Этап 8 — Game Core package

### Цель
Создать чистый rules engine.

### Команда для Claude Code

```text
Реализуй пакет packages/game-core как независимый движок правил match-3.

Нужно:
1. Создать доменные сущности и сервисы для:
   - board
   - tile
   - move validation
   - match finder
   - cascade resolver
   - scoring
   - possible moves detection
   - reshuffle
   - game session state
2. Не использовать Phaser.
3. Не использовать Telegram SDK.
4. Не использовать HTTP.
5. Сделать движок детерминированным при заданном seed.
6. Добавить unit tests:
   - initial board without ready matches
   - valid move
   - invalid move
   - multiple matches
   - cascade
   - no possible moves
   - reshuffle
   - win/lose conditions
7. Добавить README для game-core с описанием API пакета.
```

### Ожидаемый результат
- есть чистый игровой движок;
- его можно использовать и позже для server verification.

## Этап 9 — Phaser scenes skeleton

### Цель
Создать сцены игры без полной механики.

### Команда для Claude Code

```text
Сделай каркас Phaser scenes для 90s Match.

Нужно:
1. Реализовать сцены:
   - BootScene
   - PreloadScene
   - MainMenuScene
   - GameScene
   - ResultScene или overlay system
2. Добавить простую навигацию между сценами.
3. Подготовить место под HUD.
4. Подготовить место под board rendering.
5. Добавить preload ассетов через manifest.
6. Пока не внедрять всю игровую логику.
7. Не делать GameScene гигантским монолитом.
```

### Ожидаемый результат
- есть сценовая архитектура;
- можно переходить к рендерингу поля и логике игры.

## Этап 10 — Рендер поля и базовый gameplay loop

### Цель
Подключить Game Core к Phaser.

### Команда для Claude Code

```text
Интегрируй game-core с Phaser GameScene и реализуй базовый gameplay loop.

Нужно:
1. Отрисовать поле 8x8.
2. Отрисовать фишки.
3. Реализовать выбор двух соседних фишек по tap.
4. Интегрировать move validation из game-core.
5. Реализовать успешный swap.
6. Реализовать rollback invalid move.
7. Реализовать удаление матчей.
8. Реализовать падение фишек.
9. Реализовать refill.
10. Реализовать cascade resolution.
11. Блокировать input во время анимаций и каскадов.
12. Не переносить бизнес-правила в GameScene — использовать game-core.
```

### Ожидаемый результат
- игра уже играбельна локально;
- базовая механика match-3 работает.

## Этап 11 — HUD, score, moves, win/lose

### Цель
Довести игру до полноценной одной партии.

### Команда для Claude Code

```text
Добавь в GameScene полноценные игровые состояния MVP.

Нужно:
1. Реализовать HUD:
   - score
   - moves left
   - target score
2. Подключить начисление очков из game-core.
3. Реализовать лимит ходов.
4. Реализовать победу по достижению target score.
5. Реализовать поражение при исчерпании ходов.
6. Показать result overlay или result scene.
7. Добавить кнопку restart / play again.
8. Реализовать reshuffle при отсутствии доступных ходов.
9. Обновить README apps/web с описанием completed local gameplay flow.
```

### Ожидаемый результат
- полностью рабочая одиночная партия;
- MVP уже можно тестировать как игру.

## Этап 12 — Backend game session flow

### Цель
Сделать жизненный цикл партии на сервере.

### Команда для Claude Code

```text
Реализуй backend flow игровых сессий.

Нужно:
1. Сделать POST /v1/game-sessions для старта игры.
2. Сервер должен создавать game session и выдавать:
   - gameSessionId
   - seed
   - rules config
3. Сделать POST /v1/game-sessions/:id/finish.
4. Принять:
   - finalScore
   - movesUsed
   - win
   - durationMs
   - moveTrace
   - clientMeta
5. Сделать sanity checks:
   - score >= 0
   - movesUsed <= limit
   - finish only once
   - session belongs to current user
   - session is active
6. Сохранять ScoreSubmission.
7. Обновлять bestScore и статистику пользователя.
8. Добавить tests на session lifecycle.
```

### Ожидаемый результат
- игра становится не просто локальной, а серверно учтённой;
- можно хранить реальные результаты.

## Этап 13 — Frontend API integration для игровых сессий

### Цель
Связать клиентскую игру с backend-сессиями.

### Команда для Claude Code

```text
Интегрируй frontend gameplay flow с backend game sessions.

Нужно:
1. Перед началом новой игры вызывать POST /v1/game-sessions.
2. Использовать seed и rules из backend.
3. После окончания партии отправлять POST /v1/game-sessions/:id/finish.
4. Обновлять профиль игрока после приёма результата.
5. Показать итоговый best score, если он обновился.
6. Обрабатывать сетевые ошибки аккуратно.
7. Не ломать локальный игровой цикл из-за временных API ошибок.
8. Добавить явные typed DTO для игровых endpoint'ов.
```

### Ожидаемый результат
- партия живёт и завершается через backend;
- seed и результат контролируются сервером.

## Этап 14 — Leaderboard backend

### Цель
Добавить серверный leaderboard.

### Команда для Claude Code

```text
Реализуй backend leaderboard для 90s Match.

Нужно:
1. Сделать endpoints:
   - GET /v1/leaderboard/global
   - GET /v1/leaderboard/weekly
2. Добавить логику расчёта leaderboard entries.
3. Использовать best score как базу для global leaderboard.
4. Подготовить структуру для weekly leaderboard.
5. При необходимости использовать Redis cache.
6. Добавить tests.
7. Не делать пока friends leaderboard, но оставить расширяемую архитектуру.
```

### Ожидаемый результат
- на сервере есть реальные лидерборды;
- можно показывать рейтинг игрока.

## Этап 15 — Leaderboard frontend

### Цель
Показать leaderboard в Mini App.

### Команда для Claude Code

```text
Добавь frontend экран leaderboard.

Нужно:
1. Сделать отдельный UI экран или overlay leaderboard.
2. Загружать global leaderboard с backend.
3. Показывать top entries.
4. Показывать позицию текущего игрока.
5. Добавить кнопку возврата назад.
6. Интегрировать с Telegram Back Button.
7. Не смешивать leaderboard UI с GameScene логикой.
```

### Ожидаемый результат
- игрок может увидеть рейтинг;
- появляется важный retention/social элемент.

## Этап 16 — Telemetry pipeline

### Цель
Добавить событийную аналитику с первого дня.

### Команда для Claude Code

```text
Реализуй telemetry pipeline для 90s Match.

Нужно:
1. На backend сделать POST /v1/telemetry/batch.
2. На frontend сделать telemetry client с батчевой отправкой.
3. Добавить события:
   - app_opened
   - auth_success
   - game_started
   - move_valid
   - move_invalid
   - cascade_started
   - reshuffle_triggered
   - game_won
   - game_lost
   - leaderboard_opened
   - restart_clicked
4. Не отправлять каждое событие отдельным запросом.
5. Добавить базовую защиту от потери очереди при уходе со страницы.
6. Обновить документацию по event model.
```

### Ожидаемый результат
- есть аналитическая база для развития продукта;
- можно измерять реальные игровые сценарии.

## Этап 17 — Telegram bot

### Цель
Сделать полноценную точку входа в игру через Telegram.

### Команда для Claude Code

```text
Реализуй Telegram bot приложение apps/bot для 90s Match.

Нужно:
1. Использовать grammY или Telegraf.
2. Реализовать команды:
   - /start
   - /play
   - /leaderboard
   - /help
3. Добавить кнопку открытия Mini App.
4. Для /leaderboard можно использовать backend endpoint и показать top list текстом.
5. Не переносить игровую логику в бота.
6. Добавить README apps/bot с инструкцией запуска.
```

### Ожидаемый результат
- игру можно запускать через бота;
- бот остаётся entry-point слоем, а не местом для игры.

## Этап 18 — Background jobs и Redis usage

### Цель
Сделать backend более зрелым.

### Команда для Claude Code

```text
Добавь базовые фоновые job'ы и использование Redis.

Нужно:
1. Подключить BullMQ.
2. Реализовать каркас job'ов:
   - aggregate-leaderboard
   - cleanup-expired-sessions
   - verify-score
3. Использовать Redis для leaderboard cache.
4. Добавить idempotency strategy там, где это нужно.
5. Не делать пока сложный anti-cheat engine, но оставить точку расширения.
6. Обновить backend documentation.
```

### Ожидаемый результат
- backend становится ближе к production;
- появляется база под развитие live ops и anti-fraud.

## Этап 19 — Docker и local dev environment

### Цель
Сделать проект поднимаемым локально одной командой.

### Команда для Claude Code

```text
Подготовь local development environment для всего проекта 90s Match.

Нужно:
1. Создать docker-compose для:
   - postgres
   - redis
   - api
   - bot
2. Web может запускаться отдельно через Vite dev server, но опиши это в README.
3. Добавить .env.example для всех приложений.
4. Добавить инструкции:
   - install
   - db setup
   - run migrations
   - start apps
5. Сделать корневой README с полным local setup flow.
```

### Ожидаемый результат
- разработчик может быстро поднять окружение;
- меньше ручных шагов.

## Этап 20 — Stabilization и cleanup

### Цель
Сделать кодовую базу аккуратной и пригодной для продолжения разработки.

### Команда для Claude Code

```text
Проведи stabilization pass по проекту 90s Match.

Нужно:
1. Проверить архитектурные границы между слоями.
2. Убрать явные дубли.
3. Убедиться, что нет any без необходимости.
4. Проверить naming consistency.
5. Проверить README и документацию.
6. Проверить, что game-core не зависит от Phaser и Telegram.
7. Проверить, что Telegram adapter не протекает в доменную логику.
8. Проверить, что API DTO типизированы.
9. Составить финальный summary:
   - что реализовано
   - что осталось после MVP
   - какие риски есть
```

### Ожидаемый результат
- кодовая база не разваливается;
- можно переходить к post-MVP развитию.

## Как давать Claude Code работу поэтапно

Лучше всего использовать такой ритм:

Сначала дать один этап.
Потом проверить результат.
Потом следующей командой попросить двигаться дальше.

Пример короткой управляющей фразы:

```text
Выполни этап 1 из IMPLEMENTATION_PLAN.md. Работай строго в рамках этого этапа.
После завершения:
1. перечисли созданные и изменённые файлы,
2. объясни как запустить результат,
3. укажи, какие риски или допущения ты сделал.
Не переходи к следующему этапу.
```

Для следующего шага:

```text
Теперь выполни этап 2 из IMPLEMENTATION_PLAN.md.
Не переписывай заново уже созданную структуру без необходимости.
Сохраняй архитектурные границы.
```

## Лучший практический режим работы

Самый удобный сценарий такой:

1. Сначала пройти этапы 1–7 и получить инфраструктурный каркас.
2. Потом пройти этапы 8–11 и получить локально играбельную игру.
3. Потом этапы 12–16 и получить полноценный server-backed MVP.
4. Потом этапы 17–20 и довести всё до рабочего Telegram-продукта.

## Минимальные контрольные точки

### Контрольная точка A
После этапа 7:
- есть monorepo
- есть api
- есть web
- есть Telegram auth bootstrap

### Контрольная точка B
После этапа 11:
- игра полностью работает локально

### Контрольная точка C
После этапа 15:
- игра связана с backend и leaderboard

### Контрольная точка D
После этапа 20:
- MVP готов к нормальной dev/stage эксплуатации


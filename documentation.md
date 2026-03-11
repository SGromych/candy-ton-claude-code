90s Match — полная документация для разработки MVP
Стек: TypeScript + Phaser + Telegram Mini Apps SDK + полноценный backend

1. Цель документа
Нужно спроектировать и реализовать MVP игры 90s Match как Telegram Mini App.

Игра должна быть:
- полностью рабочей внутри Telegram;
- адаптированной под мобильный вертикальный экран;
- визуально оформленной в ретро-стиле 90-х;
- построенной на TypeScript + Phaser на фронтенде;
- интегрированной с Telegram Mini Apps SDK;
- подключенной к нормальному backend, который сразу заложен с запасом на развитие.

Это не прототип на коленке. Нужно сделать чистую архитектуру, чтобы после MVP можно было без переписывания добавить:

leaderboard;
daily challenge;
live ops;
квесты;
сезоны;
награды;
аналитику;
anti-cheat;
A/B-тесты;
серверные игровые режимы.

2. Продуктовые рамки MVP
Что входит в MVP
одна игра жанра match-3;
одно базовое игровое поле 8x8;
6 типов фишек в стиле предметов 90-х;
счёт;
цель по очкам;
ограничение по ходам;
победа / поражение;
рестарт;

серверная авторизация пользователя через Telegram Mini App init data;
хранение игроков, игровых сессий, результатов и базовой аналитики;
серверный leaderboard;
запуск как Telegram Mini App;
backend API;
отдельный bot/service layer для Telegram.

Что не входит в MVP
магазин;
монетизация;
бустеры;
специальные фишки;
несколько уровней;
PvP;
кланы;
push-кампании;
сложная сервер-авторитарная симуляция каждого хода;
полноценная live-ops CMS.

3. Почему именно этот стек
Фронтенд

Использовать:
TypeScript
Phaser 3
Vite

Telegram Mini Apps SDK (@tma.js/sdk)
https://core.telegram.org/bots/webapps
https://github.com/telegram-mini-apps-dev/telegram-apps

Phaser подходит для 2D HTML5-игр, работает в браузере и поддерживает JavaScript и TypeScript. В официальной документации Phaser прямо указано, что это HTML5 game framework для desktop и mobile web browsers, а TypeScript definitions доступны из пакета.

Для Telegram Mini App это особенно удобно, потому что Mini Apps по сути являются веб-приложениями внутри Telegram, получают launch parameters, theme params, viewport и платформенные методы через SDK и bridge.

Telegram integration
Использовать:
@tma.js/sdk как основной SDK для чистого TypeScript-проекта;
@tma.js/init-data-node на backend для валидации init data.

Официальная документация SDK прямо рекомендует для pure TypeScript использовать @tma.js/sdk, а не framework-specific пакет. Для backend-валидации init data есть официальный пакет @tma.js/init-data-node.

Backend
Использовать:
Node.js
TypeScript
Fastify
PostgreSQL
Redis
Prisma
JWT
grammY или Telegraf для бота
BullMQ для фоновых задач

Причина выбора:
один язык на всём проекте;
высокая скорость разработки;
хороший DX;
нормальная масштабируемость;

Redis и BullMQ пригодятся для leaderboard cache, async verification, фоновых задач, агрегаций и live ops;

PostgreSQL — основной источник истины для пользователей, игр, результатов и событий.

4. Архитектурный принцип

Проект должен быть разделён на 5 независимых слоёв:

4.1 Game Core

Чистая игровая логика, не знающая ничего про Telegram, Phaser и backend.
Тут находятся:
board state;
swap rules;
match detection;
cascade resolution;
scoring;
move accounting;
game result calculation;
possible move detection;
reshuffle logic.

4.2 Game Presentation

Отрисовка и анимации через Phaser:
сцены;
спрайты;
tween-анимации;
overlays;
HUD;
input handling.

4.3 Telegram Adapter

Изолированный слой интеграции с Telegram Mini Apps:
init SDK;
launch params;
theme params;
viewport;
vertical swipe behavior;
back button;
haptic feedback;
opening / closing hooks.

Telegram Mini Apps передают launch parameters, theme params и init data; SDK также даёт доступ к viewport, back button, haptic feedback и swipe behavior. Вертикальные свайпы можно отключать, viewport можно расширять и связывать с CSS-переменными, а Back Button и haptics имеют проверку поддержки в SDK.

4.4 API / Backend

Слой приложения:
авторизация;
users;
sessions;
game sessions;
score submission;
leaderboard;
telemetry;
admin-ready domain services.

4.5 Telegram Bot Layer

Отдельный сервис или модуль:
выдаёт кнопку запуска Mini App;
может показывать leaderboard;
может присылать deep links;
в будущем поддерживает турниры, акции, реферальные механики.

5. Общая структура репозитория

Нужен pnpm monorepo.

90s-match/
  apps/
    web/
    api/
    bot/
  packages/
    shared/
    game-core/
    ui-contracts/
    eslint-config/
    tsconfig/
  infra/
    docker/
    migrations/
    nginx/
  docs/
    architecture.md
    api.md
    gameplay.md
    deployment.md
6. Frontend architecture

6.1 Стек frontend
Vite
TypeScript
Phaser 3

@tma.js/sdk
@tma.js/bridge при необходимости mock/test env

Zustand или простой internal store без Redux
Axios или native fetch
Zod для runtime validation ответов API

Для локальной разработки Telegram Mini Apps есть test environment; в тестовом окружении допускается HTTP, тогда как в production для Mini App нужен HTTPS. Для локальной эмуляции среды документация также описывает mockTelegramEnv.

6.2 Структура frontend-приложения
apps/web/src/
  main.ts
  app/
    bootstrap/
      bootstrapApp.ts
      bootstrapTelegram.ts
      bootstrapPhaser.ts
    config/
      env.ts
      gameConfig.ts
      apiConfig.ts
  telegram/
    init.ts
    viewport.ts
    theme.ts
    backButton.ts
    swipe.ts
    haptics.ts
    launchParams.ts
  game/
    scenes/
      BootScene.ts
      PreloadScene.ts
      MainMenuScene.ts
      GameScene.ts
      ResultScene.ts
    systems/
      InputSystem.ts
      AnimationSystem.ts
      HudSystem.ts
    ui/
      TopBar.ts
      ResultOverlay.ts
      ToastOverlay.ts
    assets/
      manifest.ts
  services/
    auth/
      authClient.ts
    api/
      apiClient.ts
    leaderboard/
      leaderboardClient.ts
    telemetry/
      telemetryClient.ts
  store/
    sessionStore.ts
    playerStore.ts
    gameStore.ts
  types/
  utils/

7. Frontend responsibilities
7.1 Boot sequence

При старте приложение должно:
Инициализировать Telegram SDK.
Получить и сохранить launch params.
Получить theme params.
Инициализировать viewport.
По возможности вызвать viewport.expand().
Отключить вертикальные свайпы внутри игрового экрана.
Считать init data raw.
Отправить init data на backend для серверной авторизации.
Получить access token / app session.
Загрузить профиль и best score.
Запустить Phaser.

Launch parameters, theming и viewport поддерживаются официальной платформой; viewport можно расширять, theming можно получить через launch params или отдельный request, а vertical swipe behavior настраивается отдельным методом.

7.2 Telegram behavior rules

На фронтенде нужно:
использовать theme params для фона загрузчика и базовых цветов оболочки;
учитывать viewport.stableHeight, а не только window.innerHeight;
блокировать вертикальный скролл на игровом экране;
использовать haptic feedback на:
удачном swap;
большом match;
victory;
game over;
использовать Back Button только для возврата из leaderboard / модалок, но не для выхода из активной игровой сессии без подтверждения.

7.3 Input model

Для MVP:
основной ввод: tap first tile + tap adjacent tile;
дополнительно можно поддержать swipe later, но не делать обязательным;

ввод должен быть заблокирован во время:
swap animation;
rollback invalid move;
cascade resolution;
result overlay.

8. Phaser architecture

8.1 Сцены

Нужны следующие Phaser scenes:

BootScene
инициализация базовой среды;
чтение конфигурации;
переход в PreloadScene.

PreloadScene
загрузка ассетов;
отображение простого загрузчика;
переход в MainMenuScene.

MainMenuScene
старт игры;
показ профиля;
best score;
кнопка play;
кнопка leaderboard.

GameScene
поле 8x8;
фишки;
HUD;
логика ходов;
анимации;
события победы / поражения.

ResultScene или overlay
финальный экран;
счёт;
результат;
кнопка play again;
кнопка leaderboard.

8.2 Обязательное разделение логики

Внутри Phaser нельзя смешивать всё в одной сцене.
Нужно разделить:
scene lifecycle;
board state;
match detection;
animation queue;
hud updates;
API communication;
Telegram side effects.

9. Game Core architecture

Game Core должен жить в отдельном пакете:

packages/game-core/
  src/
    domain/
      Board.ts
      Tile.ts
      Match.ts
      Move.ts
      Cascade.ts
      Score.ts
      GameRules.ts
    services/
      BoardFactory.ts
      MatchFinder.ts
      MoveValidator.ts
      CascadeResolver.ts
      BoardShuffler.ts
      ScoringService.ts
      PossibleMoveService.ts
    engine/
      GameEngine.ts
      GameSessionState.ts
    types/
    tests/

9.1 Принципы Game Core
полностью без Phaser;
полностью без Telegram;
полностью без HTTP;
полностью детерминированный при заданном seed;
покрыт unit tests.

9.2 Почему нужен deterministic core
Это позволит:
воспроизводить игровые сессии;
отлаживать баги;
строить anti-cheat позже;
валидировать спорные результаты на backend;
использовать один и тот же core в client и server verifier.

10. Backend architecture

10.1 Общий стек backend
Node.js
TypeScript
Fastify
Prisma
PostgreSQL
Redis
BullMQ
JWT
OpenAPI
Pino logger

10.2 Структура backend
apps/api/src/
  main.ts
  app.ts
  config/
  plugins/
    prisma.ts
    redis.ts
    jwt.ts
    telemetry.ts
  modules/
    auth/
    users/
    game-sessions/
    scores/
    leaderboards/
    telemetry/
    health/
    admin/
  domain/
    entities/
    services/
    repositories/
  jobs/
    verify-score.job.ts
    aggregate-leaderboard.job.ts
    cleanup.job.ts
  lib/
    telegram/
      validateInitData.ts
      parseInitData.ts
  types/

11. Backend responsibilities
Backend должен сразу уметь:
валидировать Telegram init data;
создавать или обновлять пользователя;
выдавать app session token;
создавать игровую сессию;
принимать результат игры;
хранить best score;
строить leaderboard;
писать telemetry;
вести audit logs;
быть готовым к асинхронной верификации результатов.

12. Telegram auth flow

12.1 Что используется как источник доверия
Telegram Mini Apps передают tgWebAppData, то есть init data. Официальная документация прямо указывает, что init data может использоваться как authentication / authorization factor. Для этого её нужно валидировать на backend.

12.2 Auth flow
Нужно реализовать такой поток:
Frontend получает initDataRaw из Telegram environment.
Frontend вызывает POST /v1/auth/telegram.

Backend валидирует подпись init data через @tma.js/init-data-node.
Backend парсит init data.

Backend извлекает:
telegram user id
username
first_name
last_name
language_code
photo_url, если есть

Backend создаёт или обновляет local user.
Backend создаёт app session.

Backend возвращает:
access token
refresh token или session token
player profile
feature flags

12.3 Правила безопасности
не доверять user id, пришедшему отдельно от init data;
не доверять score, пока не проверена app session;
не хранить bot token на frontend;
init data валидировать только на backend;
session token должен быть короткоживущим;
refresh token можно сделать дольше, но в MVP допустимо ограничиться одним короткоживущим app token и silent re-auth через Telegram.

13. Domain model backend
13.1 Основные сущности

User
Локальная запись игрока.

Поля:
id
telegramUserId
username
firstName
lastName
languageCode
avatarUrl
createdAt
updatedAt
lastSeenAt
isBlocked
bestScore
totalGames
totalWins
AuthSession

Сессия приложения.

Поля:
id
userId
tokenId
issuedAt
expiresAt
deviceInfo
platform
appVersion
revokedAt
GameSession

Одна начатая партия.

Поля:
id
userId
sessionStatus
seed
boardConfigVersion
rulesVersion
startedAt
finishedAt
movesLimit
targetScore
finalScore
movesUsed
win
submitStatus
verificationStatus
ScoreSubmission

Отправка результата игры.
Поля:
id
gameSessionId
userId
score
payloadJson
receivedAt
acceptedAt
rejectedAt
rejectReason
LeaderboardEntry

Материализованное представление или отдельная таблица лидеров.

Поля:
id
periodType
periodKey
userId
bestScore
rank
updatedAt
TelemetryEvent

Событие аналитики.

Поля:
id
userId nullable
gameSessionId nullable
eventName
eventTime
payloadJson
appVersion
platform
buildType

14. Игровая сессия и anti-cheat strategy

Для MVP не нужно строить тяжёлый fully authoritative server gameplay.
Но backend должен быть спроектирован так, чтобы позже можно было добавить replay verification.

14.1 MVP-подход

Использовать схему:
Backend создаёт game_session.

Backend выдаёт:
gameSessionId
seed
rules config

Client запускает детерминированную игру на основе seed.

После завершения client отправляет:
finalScore
movesUsed
win
durationMs
moveTrace
optional checksum

Backend проводит:
auth check
schema validation
sanity checks
basic fraud heuristics

Если всё ок — результат принимается.

Асинхронно можно запустить verifier job later.

14.2 Какие проверки нужны уже в MVP
score >= 0;
movesUsed <= movesLimit;
durationMs > минимального порога;
moveTrace length соответствует movesUsed;
userId берётся только из validated auth session;
одна game session не может быть submitted дважды;
session должна быть started и not expired;
невозможны два финальных submit подряд для одной и той же session.

14.3 Почему так
Это даёт:
быстрый MVP;
меньше backend complexity;
возможность позже внедрить replay verification без поломки API.

15. API design
Все endpoint'ы версии v1.

15.1 Auth
POST /v1/auth/telegram
Авторизация через Telegram init data.

Request:

{
  "initDataRaw": "query-string-from-telegram",
  "platform": "ios|android|tdesktop|web",
  "appVersion": "1.0.0"
}

Response:

{
  "accessToken": "jwt",
  "expiresIn": 3600,
  "player": {
    "id": "uuid",
    "telegramUserId": "123456789",
    "username": "user",
    "firstName": "John",
    "bestScore": 1200,
    "totalGames": 5
  },
  "featureFlags": {
    "leaderboardEnabled": true
  }
}

15.2 Player
GET /v1/me
Возвращает профиль игрока.

GET /v1/me/stats
Возвращает:
best score
total games
total wins
avg score
current streak placeholder

15.3 Game sessions
POST /v1/game-sessions
Создать новую игровую сессию.

Request:
{
  "mode": "classic"
}

Response:

{
  "gameSessionId": "uuid",
  "seed": "server-generated-seed",
  "rules": {
    "boardRows": 8,
    "boardCols": 8,
    "movesLimit": 20,
    "targetScore": 3000,
    "tileTypes": 6
  },
  "expiresAt": "2026-03-10T12:00:00Z"
}
POST /v1/game-sessions/:id/finish

Отправить итог партии.
Request:

{
  "finalScore": 3450,
  "movesUsed": 19,
  "win": true,
  "durationMs": 182000,
  "moveTrace": [
    { "from": [3,4], "to": [3,5], "t": 1520 },
    { "from": [2,1], "to": [3,1], "t": 8320 }
  ],
  "clientMeta": {
    "appVersion": "1.0.0",
    "viewport": "390x844"
  }
}

Response:

{
  "accepted": true,
  "bestScoreUpdated": true,
  "bestScore": 3450,
  "rankInfo": {
    "globalRank": 128
  }
}
GET /v1/game-sessions/:id

Получить состояние игровой сессии.

15.4 Leaderboard
GET /v1/leaderboard/global
GET /v1/leaderboard/weekly
GET /v1/leaderboard/friends

Friends можно оставить заглушкой, но endpoint сразу предусмотреть.

Response:

{
  "period": "global",
  "entries": [
    {
      "rank": 1,
      "playerId": "uuid",
      "displayName": "Alex",
      "score": 8900
    }
  ],
  "me": {
    "rank": 245,
    "score": 3450
  }
}
15.5 Telemetry
POST /v1/telemetry/batch

Принимает пачку событий.

Request:

{
  "events": [
    {
      "eventName": "game_started",
      "eventTime": "2026-03-10T10:00:00Z",
      "gameSessionId": "uuid",
      "payload": {
        "mode": "classic"
      }
    }
  ]
}

Response:

{
  "accepted": 1
}
16. Event model
Нужно с первого дня писать события.
Минимальный набор:
app_opened
auth_success
auth_failed
main_menu_opened
game_started
move_valid
move_invalid
cascade_started
cascade_finished
reshuffle_triggered
game_won
game_lost
score_submitted
score_rejected
leaderboard_opened
restart_clicked

Эти события писать батчами на backend.

17. Redis responsibilities

Redis использовать для:
cache leaderboard;
rate limiting;
idempotency keys;
temporary anti-fraud counters;
BullMQ queues;
hot counters для аналитики.

18. Background jobs

Нужны фоновые job'ы:
aggregate-leaderboard
пересчитывает leaderboard;
обновляет Redis cache;

пишет materialized leaderboard entries.
verify-score

асинхронно проверяет подозрительные результаты;

в MVP может быть заглушкой с sanity checks;
позже станет replay verifier.

cleanup-expired-sessions
завершает истёкшие game sessions;

чистит временные ключи.
analytics-rollup

считает DAU, games played, avg score, win rate.

19. База данных

Использовать PostgreSQL + Prisma.
Таблицы MVP
users
auth_sessions
game_sessions
score_submissions
leaderboard_entries
telemetry_events
feature_flags optional
app_config optional

Индексы
Обязательные индексы:
users.telegram_user_id
game_sessions.user_id
game_sessions.started_at
score_submissions.game_session_id
leaderboard_entries.period_type + period_key + rank
telemetry_events.event_name + event_time

20. Telegram-specific implementation rules
20.1 Launch params

Приложение должно уметь читать launch parameters и сохранять их сразу при старте, потому что они критичны для auth/session bootstrap. Документация отдельно отмечает launch parameters как основной источник данных окружения Mini App.

20.2 Init data

Init data должна использоваться только как raw строка, передаваемая на backend для валидации подписи. Официальные материалы прямо рекомендуют backend validation для auth.

20.3 Theme params

Использовать:
loader background;
fallback colors;
status bar / shell-adjacent элементы.

Telegram Mini Apps передают tgWebAppThemeParams, а также поддерживают получение темы через метод и событие theme_changed.

20.4 Viewport
Нужно:
монтировать viewport;
использовать stable height;
вызывать expand;
корректно переживать resize.

Telegram SDK поддерживает bind CSS vars, expand и fullscreen APIs для viewport.

20.5 Swipe behavior

На игровом экране нужно отключить вертикальные свайпы контента, чтобы жесты не конфликтовали с игрой. Telegram прямо поддерживает настройку vertical swipe behavior.

20.6 Haptics

Использовать только через support check. SDK имеет isSupported и методы impact notification.

20.7 Back button

Использовать для внутренней навигации Mini App. Компонент имеет проверку поддержки и предназначен для возврата в routing history или кастомной обработки.

21. Bot architecture

Нужен отдельный apps/bot.

Задачи бота:
выдача кнопки Play 90s Match;
deep link / startapp link;
leaderboard command;
support команды;
future promo entry point.

Команды бота для MVP
/start
/play
/leaderboard
/help

Бот не должен содержать игровую логику.
Он только точка входа и канал коммуникации.

22. Admin-ready design

Даже если admin panel не входит в MVP, backend должен быть готов к этому.

Сразу предусмотреть:
feature_flags
app_config
rules_version
board_config_version

Это нужно, чтобы позже:
менять target score;
менять moves limit;
включать/отключать leaderboard;
запускать A/B-тесты;
переключать assets/versioning.

23. Deployment architecture

23.1 Environments

Нужны:
local
dev
stage
prod

23.2 Infra for MVP

frontend static build на CDN / nginx;
api в Docker;
bot в Docker;
PostgreSQL;
Redis;
reverse proxy;
HTTPS обязательно для production Mini App, тогда как test environment Telegram допускает HTTP во время разработки.

23.3 ENV variables

Web
VITE_API_BASE_URL
VITE_APP_VERSION
VITE_TELEGRAM_DEBUG
VITE_SENTRY_DSN optional
API
PORT
NODE_ENV
DATABASE_URL
REDIS_URL
JWT_SECRET
JWT_EXPIRES_IN
TG_BOT_TOKEN
TG_BOT_SECRET
CORS_ORIGIN
SENTRY_DSN optional

Bot
BOT_TOKEN
API_BASE_URL
MINI_APP_URL

24. Logging and observability

Нужно сразу добавить:
request logs;
structured JSON logs;
error boundary на frontend;
server health endpoints;
correlation id;
basic metrics.
Health endpoints
GET /health/live
GET /health/ready

25. Testing strategy

25.1 Frontend
unit tests для utility modules;
integration tests для auth bootstrap;
e2e smoke test для critical flow.

25.2 Game Core
Обязательные unit tests:
initial board without matches;
valid swap;
invalid swap rollback;
multiple matches;
intersections;
cascade chain;
no possible moves -> reshuffle;
win/lose detection.

25.3 Backend
auth validation tests;
JWT/session tests;
game session lifecycle tests;
duplicate submission tests;
leaderboard tests;
telemetry ingestion tests.

26. Definition of done для MVP
MVP считается готовым, когда:
Бот открывает Mini App.
Mini App корректно стартует в Telegram.
Frontend авторизуется через Telegram init data.
Игрок может начать новую игру.
Игра корректно работает:
swap
match
cascade
score
win
lose

Результат отправляется на backend.
Backend сохраняет game session и score.
Профиль игрока обновляется.
Leaderboard доступен и показывает реальные данные.
Телеметрия пишется.
Всё работает на мобильном экране Telegram без конфликтов со свайпами и viewport.

27. Порядок разработки для Claude Code

Ниже обязательный порядок работ. Делать именно так.

Phase 1 — Monorepo bootstrap
Создать:
pnpm workspace
apps/web
apps/api
apps/bot
packages/game-core
shared configs

Phase 2 — Backend skeleton

Сделать:
Fastify app
Prisma schema
PostgreSQL connection
Redis connection
auth module
user module
game session module
leaderboard module
telemetry module
OpenAPI docs

Phase 3 — Telegram auth
Сделать:
POST /v1/auth/telegram
валидацию init data через @tma.js/init-data-node
создание local user
выдачу JWT
middleware auth guard

Phase 4 — Game Core
Сделать:
board generator
move validator
match finder
cascade resolver
shuffle logic
score logic
tests

Phase 5 — Phaser frontend

Сделать:
boot flow
preload assets
menu scene
game scene
result overlay
HUD
game loop integration с game-core

Phase 6 — Telegram integration
Сделать:
sdk init
viewport
expand
theme
swipe disable
haptic feedback
back button

Phase 7 — API integration
Сделать:
auth bootstrap
create game session
finish game session
fetch leaderboard
send telemetry batch

Phase 8 — Bot
Сделать:
/start
/play
/leaderboard
Mini App launch button

Phase 9 — Polish
Сделать:
error handling
loading states
logs
analytics
README
docker-compose for local dev

28. Технические ограничения
не использовать React для основного игрового поля;
не смешивать Phaser state и backend DTO в одной модели;
не хранить игровую логику только в сценах;
не доверять финальному score без session checks;
не валидировать Telegram auth на frontend;
не использовать один огромный файл GameScene.ts на всю игру;
не делать tight coupling между Telegram SDK и Game Core.

29. Что именно должен сгенерировать Claude Code
Claude Code должен сгенерировать:
Monorepo
весь workspace
package.json
pnpm-workspace.yaml
tsconfig hierarchy
eslint/prettier configs

Frontend
Vite + TypeScript + Phaser app

Telegram adapter layer
Phaser scenes
API client
session store
working game MVP

Backend
Fastify app
Prisma schema
migrations
JWT auth
Telegram auth module
game session flow
leaderboard flow
telemetry ingestion
health checks

Bot
telegram bot entrypoint
/start
/play
/leaderboard

Mini App button
Infra
docker-compose
.env.example

README
seed scripts

30. Ключевой architectural outcome
Итоговая система должна иметь такой профиль:
frontend отвечает за UX, rendering и local gameplay;
game-core отвечает за rules engine;
backend отвечает за identity, sessions, persistence, leaderboard и telemetry;
bot отвечает за Telegram entry point;
Telegram SDK layer остаётся тонким и изолированным.

Именно так проект останется расширяемым и не превратится в неуправляемую смесь Phaser-кода, Telegram-specific кода и API-вызовов.

31. Дополнительные указания для Claude Code
При генерации кода нужно соблюдать правила:
весь код на TypeScript;
строгая типизация;
без any, кроме обоснованных исключений;
DTO валидировать через Zod или аналог;
backend responses типизировать;
использовать domain-oriented naming;
логика игры должна быть покрыта тестами;
все модули должны иметь README или doc comments там, где это помогает;
архитектура должна быть понятна следующему разработчику без устных пояснений.

32. Финальная цель
После первой итерации должен получиться рабочий, запускаемый, структурно правильный Telegram Mini App game project, который:
можно открыть из Telegram-бота;
можно поднять локально через Docker;
можно авторизовать через Telegram init data;
можно сыграть одну полноценную партию;
можно сохранить результат на сервер;
можно увидеть себя в leaderboard.
# План реализации

## Стек

Требование задания — TypeSpec-контракт → OpenAPI → SDK фронтенда.

| Слой        | Выбор                                         | Почему                                                                                                                                                                                          |
| ----------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Контракт    | TypeSpec → OpenAPI 3.1 (`@typespec/openapi3`) | официальный emitter, ядро задания                                                                                                                                                               |
| Бекенд      | Node + Hono + TypeScript                      | лёгкий; типы из той же OpenAPI (`openapi-typescript`), zod-валидация                                                                                                                            |
| Фронтенд    | Vite + React + TypeScript + **Mantine**       | SPA без SSR; у Mantine готовый Calendar/DatePicker — под сценарий букинга                                                                                                                       |
| SDK клиента | `@hey-api/openapi-ts`                         | зрелый генератор TS-клиента из OpenAPI (проверено; альтернативы: orval, openapi-fetch)                                                                                                          |
| Хранение    | в памяти + async-мьютекс                      | Node однопоточен, но между проверкой слота и записью есть `await`; мьютекс сериализует букинг — гонки двух одновременных запросов решены без БД; ограничение «перезапуск сбрасывает» — в README |
| Тесты       | Vitest                                        | дымовый тест на каркасе, юниты и интеграция — с фичами                                                                                                                                          |
| Деплой      | Render (один сервис: API + собранная статика) | просто, бесплатно, без CORS                                                                                                                                                                     |

## Инструменты проверок (по dev-quality-gates)

Подборка: `github.com/mokevnin/dev-quality-gates` (бывший dev-guardrails), инструкция агента — `docs/adopt.md`.

| Задача                    | Инструмент                                                                                                                |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Toolchain, версии, задачи | mise (node 26.13.0, hk, jactionlint, typos; experimental = true, pitchfork для daemons). Все версии — точные, не `latest` |
| Git-хуки                  | hk (`hk.pkl`): pre-commit — быстрые проверки staged-файлов + commitlint; pre-push — полные                                |
| Lint + формат             | Oxlint + oxfmt (рекомендация подборки; вместо ESLint+Prettier)                                                            |
| Типы                      | `tsc --noEmit` strict (server + web)                                                                                      |
| Тесты                     | Vitest, дымовый тест: приложение поднимается и отвечает                                                                   |
| Неиспользуемое            | Knip (проверить шум на каркасе)                                                                                           |
| OpenAPI lint              | vacuum — подключить на шаге контракта                                                                                     |
| CI lint                   | jactionlint                                                                                                               |
| Опечатки                  | typos                                                                                                                     |
| Коммиты                   | Conventional Commits, commitlint в хуке; release-please — после первой фичи                                               |

Не берём на каркасе: StrykerJS (мутационное — появятся фичи), OSV-Scanner/Betterleaks (секретов нет, скан по расписанию позже), dependency-cruiser/syncpack (архитектурных правил нет), agnix/rumdl/lychee (доков мало).

Одна команда проверок: `mise run check` = oxlint + oxfmt --check + tsc + vitest. Её же вызывает CI (на push) и pre-push хук. Схема уровней — по patterns.md подборки.

Оговорка: первоклассного генератора серверных маршрутов из OpenAPI в TS-мире нет — бекенд пишется по контракту, типы генерируются, соответствие проверяется тестами (путь, разрешённый заданием).

## Процесс

- Трекер — GitHub Issues (`gh` CLI); конфигурация — `docs/agents/issue-tracker.md`, метки триажа — `docs/agents/triage-labels.md`.
- Конвейер скиллов (mattpocock/skills, установлены в `.agents/skills/`): обсуждение → `to-spec` → `to-tickets` → `implement-spec`, ревью изменений — `code-review`.
- Домен: словарь `GLOSSARY.md` в корне + решения в `docs/adr/` (создаются лениво по ходу работы, см. `docs/agents/domain.md`).

## Фиксированные правила (в спецификации)

- Владелец один, задан кодом; без авторизации.
- Часовой пояс `Europe/Moscow`, часы работы `10:00–19:00`.
- Окно записи: завтра … +14 дней.
- Шаг стартов слотов: 30 минут; слот = длительность типа, должен целиком влезать в рабочие часы.
- Пересечение строгое (`start < existing.end && end > existing.start`) — подряд-встречи разрешены, частичное наложение разных типов — нет.
- Гонка двух одновременных запросов: одна бронь успешна, вторая — `409`.
- Все времена в API — наивные ISO-строки в таймзоне владельца (без `Z`).
- Правила формализованы операцией `GET /api/scheduling-policy`.

## API-контракт (7 операций)

```
GET    /api/scheduling-policy          — правила: таймзона, часы, шаг, окно
GET    /api/event-types                — каталог
POST   /api/event-types                — создать тип (владелец)
GET    /api/event-types/{id}           — детали типа
GET    /api/event-types/{id}/slots     — свободные слоты по дням окна
POST   /api/bookings                   — бронь {eventTypeId, start, guestName, guestEmail}
GET    /api/bookings                   — предстоящие (владелец)
```

## Экраны (по референсу Cal.com)

1. `/` — каталог: карточки типов (название, описание, длительность)
2. `/event-types/:id` — шапка типа + календарь 14 дней + слоты дня + форма (имя, email) → экран успеха
3. `/owner` — создание типа (название, описание, длительность) + список предстоящих

## Шаги

1. **Каркас приложения** ✅ (выполнен; по официальным getting started Hono / Vite / Mantine):
   - `mise` + активация; `mise.toml`: инструменты, задачи (`install`/`dev`/`check`/`test`/`build`), hooks (`enter` → `mise install`), daemons (server+web через pitchfork, experimental)
   - `server/` — Hono + TS strict, `GET /api/health`, вход `@hono/node-server`
   - `web/` — Vite + React + TS + Mantine, стартовая страница
   - дымовый тест (Vitest): реальный `serve()` на ephemeral-порту + `fetch`
   - oxlint + oxfmt + Knip + typos + jactionlint + shellcheck — через mise, не через npm
   - `hk.pkl`: pre-commit (формат staged + фикс), commit-msg (Conventional Commits), pre-push (полные)
   - `.github/workflows/ci.yml`: на каждый push → mise + `mise run check` (hexlet-check.yml не тронут)
   - `/init` → AGENTS.md сокращён (команды, гетчи окружения, устройство, правила)
   - проверено: проверки падают на нарушении (adopt.md §6), CI зелёный
2. TypeSpec-контракт → emit `openapi.yaml` в репо (+ vacuum lint спеки)
3. Генерация: SDK в `web/`, типы в `server/` (generated-code gate в CI)
4. Сервер: in-memory стор, логика слотов (окно/часы/шаг), мьютексный букинг, 409 на пересечение
5. Тесты: слоты, пересечения (частичное / разные типы / подряд), гонка 2×`Promise.all`
6. UI: три экрана, Mantine (Calendar для выбора дня)
7. README: установка, сценарий (уже есть), ограничение про память
8. Деплой на Render

## Референс

Изучен по живому аккаунту `cal.com/kirill-demo-386` (пройден весь путь: создание типа → публикация → букинг гостем → запись у владельца). Детали — в README.md.

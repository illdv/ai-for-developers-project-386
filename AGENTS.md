# AGENTS.md

## Команды

- `mise run check` — все проверки (oxlint, oxfmt, typos, jactionlint, knip, typecheck, тесты API, Playwright, «перегенерация без диффа»). Должна быть зелёной до завершения любой задачи.
- `mise run generate` — TypeSpec (`contract/main.tsp`) → `contract/openapi.yaml` (+ vacuum) → SDK `web/src/client`, типы `server/src/generated/api.ts` и zod-схемы `server/src/generated/zod` (валидация тел запросов и проверка ответов в API-тестах). Сгенерированное коммитится, руками не правится.
- `mise run dev` — сервер (3000) и веб (5173). Фоном: `mise daemons start` / `mise daemons stop` / `mise daemons ls`.
- `mise run install` — npm-зависимости; `mise run build` — сборка обоих пакетов.
- Точечно: `npm run lint`, `npm run typecheck`, `npm test -w server`, `mise run e2e` (Playwright).

## Гетчи окружения

- В неинтерактивном shell (агент, CI-скрипты) mise нет в PATH — вызывай `~/.local/bin/mise` или `mise exec -- <команда>`.
- oxlint, oxfmt и knip — инструменты mise (версии в `mise.toml`), НЕ npm-зависимости. Не добавляй их в package.json.

## Устройство

- Монорепо npm workspaces: `contract/` — TypeSpec-контракт и генераторы, `server/` — Hono API (entry `src/index.ts`, фабрика `createApp({ now, eventTypes })` в `src/app.ts`), `web/` — Vite + React + Mantine, API только через SDK `web/src/client`.
- Референс продукта — `cal.com/kirill-demo-386` (аналог Cal.com; по ссылке видна только гостевая сторона, экраны владельца — в README.md «Что берём из референса Cal.com»). План и статус шагов — `docs/plan.md`.
- Git-хуки — hk (`hk.pkl`): pre-commit форматирует staged-файлы, commit-msg проверяет формат сообщения, pre-push гоняет полные проверки.
- Времена в API — строки ISO в таймзоне владельца Europe/Moscow; правила окна бронирования — в README.md и docs/plan.md.

## Agent skills

### Вызов названных скиллов

Если человек явно называет скилл (`/grill-with-docs`, `/implement`, …) — вызывай его через skill-инструмент по точному ID сразу. Отсутствие скилла в списке доступных — не повод отказываться или восстанавливать его содержимое по памяти: скиллы с `disable-model-invocation: true` скрыты из списка модели, но зарегистрированы и загружаются по ID (проверено на `grill-with-docs`).

### Issue tracker

Issues живут в GitHub Issues репозитория, операции через `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Пять канонических ролей: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` в корне + `docs/adr/`. See `docs/agents/domain.md`.

## Правила

- Коммиты и пуши — только по явной команде человека.
- Коммиты — Conventional Commits: `feat:`, `fix:`, `docs:`, `build:`, `ci:`, `test:`, `chore:`.
- Коммит реализации ссылается на тикет, который он закрывает: номер issue в скобках в конце заголовка — `feat: запись на свободный слот (#12)`.
- Не отключай правила линтеров ради прохождения проверки. Исключение — узкое (файл + правило), с причиной и согласием человека.

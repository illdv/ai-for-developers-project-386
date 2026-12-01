# AGENTS.md

## Команды

- `mise run check` — все проверки (oxlint, oxfmt, typos, jactionlint, knip, typecheck, тесты). Должна быть зелёной до завершения любой задачи.
- `mise run dev` — запуск сервера и веба; `mise daemons start` / `mise daemons stop` — то же как фоновые процессы, `mise daemons ls` — статус.
- `mise run install` — установка npm-зависимостей (после смены package.json).
- Точечные: `npm run lint`, `npm run typecheck`, `npm test -w server`, `mise run build`.

## Устройство

- Монорепо npm workspaces: `server/` — Hono API (порт 3000), `web/` — Vite + React + Mantine (порт 5173), `specs/` — TypeSpec-контракт.
- Версии инструментов зафиксированы в `mise.toml` (node, oxlint, oxfmt, knip, typos, jactionlint, shellcheck, hk, pitchfork). Не добавляй их в npm-зависимости.
- Git-хуки — hk (`hk.pkl`): pre-commit форматирует staged-файлы, commit-msg проверяет формат сообщения, pre-push гоняет полные проверки.
- API-контракт — источник истины: `specs/` (TypeSpec) → OpenAPI → SDK `web/` и типы `server/`. Генерированные файлы не правятся руками.

## Правила

- Коммиты — Conventional Commits: `feat:`, `fix:`, `docs:`, `build:`, `ci:`, `chore:`.
- Не отключай правила линтеров, чтобы пройти проверку. Исключение — узкое (файл + правило), с причиной и согласием человека.
- Времена в API — строки ISO в таймзоне владельца Europe/Moscow (правила окна бронирования — в README и docs/plan.md).

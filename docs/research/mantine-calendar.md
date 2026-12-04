# Mantine Calendar/DatePicker для страницы записи

Ticket: #4 (часть карты #1). Версия: `@mantine/core` 9.8.3 (`package-lock.json`), значит `@mantine/dates` **9.8.3**.
Факты сверены с документацией mantine.dev (LLM-версии страниц) и с исходниками опубликованного тарбола `@mantine/dates@9.8.3` (`npm pack`).

## TL;DR

- Ставить: `npm install -w web @mantine/dates@9.8.3 dayjs` (peer `@mantine/core`/`@mantine/hooks` пинятся **точно** `9.8.3`, `dayjs >=1.0.0`).
- CSS: `import '@mantine/dates/styles.css'` **после** `@mantine/core/styles.css`.
- Значения — строки без таймзоны: дата `YYYY-MM-DD`, дата-время `YYYY-MM-DD HH:mm:ss`. `onChange` отдаёт строку.
- Отключение дней: `excludeDate(date: string) => boolean`; `minDate`/`maxDate` принимают `YYYY-MM-DD` или `Date`; `getDayProps(date)` — произвольные пропсы `Day` (включая `disabled`, `selected`, `onClick`).
- Русский: `import 'dayjs/locale/ru'` + `<DatesProvider settings={{ locale: 'ru' }}>`.
- **Таймзон нет**: опция `timezone` в `DatesProvider` удалена в 8.x. Компоненты таймзоны не знают вовсе.
- Слоты времени: `TimeGrid` (`data` в `HH:mm`, `disableTime`, `minTime`/`maxTime`) + хелпер `getTimeRange`.

## Пакеты и версии

| Факт                                                                                                                                                               | Источник                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `@mantine/dates@9.8.3` peerDependencies: `@mantine/core: 9.8.3`, `@mantine/hooks: 9.8.3`, `react ^19.2.0`, `react-dom ^19.2.0`, `dayjs >=1.0.0`; dependency `clsx` | `npm view @mantine/dates@9.8.3 peerDependencies dependencies`                                        |
| Установка `npm install @mantine/dates dayjs`; dayjs обязателен, заменить другой библиотекой нельзя                                                                 | https://mantine.dev/dates/getting-started/ ([md](https://mantine.dev/llms/dates-getting-started.md)) |
| Стили: `import '@mantine/dates/styles.css'` после `@mantine/core/styles.css`; без этого календари «выглядят сломанными». В пакете также есть `styles.layer.css`    | там же; https://mantine.dev/llms/q-dates-missing-styles.md; содержимое тарбола                       |

Внимание: 2026-12-04 вышел `@mantine/dates` 9.9.0. Т.к. peer на core точный, ставить ровно `9.8.3` (или поднимать core/hooks/dates вместе).

## Формат значений

> `@mantine/dates` components work with date strings: `YYYY-MM-DD` or `YYYY-MM-DD HH:mm:ss` depending on the component. Those strings do not include any timezone-specific information.
> — https://mantine.dev/llms/dates-getting-started.md

Исходник 9.8.3 (`lib/types/GeneralTypes.d.ts`): `DateStringValue = string` (`YYYY-MM-DD`), `DateTimeStringValue = string` (`YYYY-MM-DD HH:mm:ss`); `DateValue = DateStringValue | Date | null`. Нормализация внутри — `toDateString(v) = dayjs(v).format('YYYY-MM-DD')` (`esm/utils/to-date-string/to-date-string.mjs`).

С 8.x `onChange` и прочие колбэки отдают строки, не `Date` — https://mantine.dev/llms/guides-7x-to-8x.md («Date string values»).

## Отключение дней, границы

Пропсы `Month` (наследуются `Calendar`/`DatePicker`/`DatePickerInput`), `lib/components/Month/Month.d.ts`:

```ts
getDayProps?: (date: DateStringValue) => Omit<Partial<DayProps>, 'classNames' | 'styles' | 'vars'> & DataAttributes;
excludeDate?: (date: DateStringValue) => boolean;   // "determine whether the day should be disabled"
minDate?: DateStringValue | Date;
maxDate?: DateStringValue | Date;
hideOutsideDates?: boolean;
highlightToday?: boolean;
renderDay?: RenderDay;
```

Логика (`esm/components/Month/Month.mjs`):

```js
const isDayDisabled = (date) =>
  !!excludeDate?.(date) ||
  !isBeforeMaxDate(date, toDateString(maxDate)) ||
  !isAfterMinDate(date, toDateString(minDate));
// <Day disabled={isDayDisabled(date)} ... {...dayProps} />
```

- `getDayProps` раскладывается **после** `disabled`, поэтому может и переопределить его, но для отключения канонично `excludeDate`.
- `minDate`/`maxDate` дополнительно блокируют кнопки prev/next, если страница вне диапазона — https://mantine.dev/llms/dates-date-picker.md («Min and max date»).
- `excludeDate` — https://mantine.dev/llms/dates-date-picker.md («Exclude dates»); `getDayProps` — там же («Add props to day, year and month control»).
- `Calendar` — база для кастомных пикеров: выбор/клик делается через `getDayProps({ selected, onClick })` — https://mantine.dev/llms/dates-calendar.md («Custom date pickers»). Для страницы записи достаточно `DatePicker` (inline, `type="default"`).

Пример под окно бронирования (14 дней, дни без свободных слотов выключены):

```tsx
<DatePicker
  value={day} // 'YYYY-MM-DD' | null
  onChange={setDay}
  minDate={todayMsk} // 'YYYY-MM-DD', считать в Europe/Moscow, не по браузеру
  maxDate={lastDayMsk}
  excludeDate={(d) => !daysWithFreeSlots.has(d)}
/>
```

## Локаль

`DatesProvider` settings в 9.8.3 (`lib/components/DatesProvider/DatesProvider.d.ts`): `locale`, `firstDayOfWeek`, `weekendDays`, `labelSeparator`, `consistentWeeks`. Дефолты: `locale: 'en'`, `firstDayOfWeek: 1` (пн), `weekendDays: [0, 6]`.

```tsx
import "dayjs/locale/ru";
import { DatesProvider } from "@mantine/dates";

<DatesProvider settings={{ locale: "ru" }}>…</DatesProvider>;
```

- Модуль локали dayjs импортировать обязательно — https://mantine.dev/llms/dates-getting-started.md («DatesProvider»).
- Локаль можно переопределить на компоненте пропом `locale` — https://mantine.dev/llms/dates-date-picker.md («Localization»).
- Альтернатива: все `*Format` пропсы принимают функцию `(date: string) => ReactNode`, можно форматировать через `Intl.DateTimeFormat` без dayjs-локалей — getting-started, «Formatting without dayjs». Там же предупреждение: `new Date('YYYY-MM-DD')` парсится как UTC, нужно `new Date(`${value}T00:00:00`)`.

## Таймзона

- `DatesProvider` **больше не поддерживает `timezone`** (удалено в 8.x): https://mantine.dev/llms/guides-7x-to-8x.md («DatesProvider timezone»). В 9.8.3 в исходниках `@mantine/dates` слова `timezone` нет вообще (grep по `lib`/`esm`).
- Официальная рекомендация: компоненты работают со строками, таймзону навешивать своей библиотекой (dayjs/luxon/date-fns) — там же.
- Единственное место, где компонент смотрит на часы браузера: `data-today` у `Day` = `dayjs(date).isSame(new Date(), 'day')` (`esm/components/Day/Day.mjs`), влияет только на подсветку `highlightToday`.

Вывод для нашего API (наивные ISO в Europe/Moscow, `docs/plan.md`): это совпадает с моделью Mantine — **ничего не конвертировать**.

- `'2026-12-05T10:00:00'` → дата для календаря: `s.slice(0, 10)` (`'2026-12-05'`); время для `TimeGrid`: `s.slice(11, 16)` (`'10:00'`).
- Обратно: `` `${day}T${time}:00` ``.
- Не прогонять через `new Date(...)`/`toISOString()` — это вносит таймзону браузера/UTC. `dayjs('2026-12-05T10:00:00').format(...)` безопасен только для форматирования (парсит в локальной зоне и форматирует в ней же), плагин `dayjs/plugin/timezone` не нужен.
- «Сегодня» для `minDate` брать из бэкенда/политики (Moscow), а не из браузера, если пользователь может быть в другой зоне. `highlightToday` лучше не включать (браузерная зона).

## Выбор времени: TimeGrid

https://mantine.dev/llms/dates-time-grid.md; `lib/components/TimeGrid/TimeGrid.d.ts`:

- `data: string[]` — время в 24h (`'10:00'`), уникальные значения; `value`/`onChange` — `string | null`.
- `disableTime?: string[] | ((time: string) => boolean)`, `minTime`/`maxTime`, `getControlProps(time)`, `allowDeselect`, `disabled`.
- `getTimeRange({ startTime: '10:00', endTime: '18:30', interval: '00:30' })` — генерация сетки (экспорт из `@mantine/dates`).

Для страницы записи проще отдавать в `data` только свободные слоты дня (из API), либо полную сетку + `disableTime` для занятых.

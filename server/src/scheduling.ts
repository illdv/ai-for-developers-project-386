import type { DaySlots, SchedulingPolicy } from "./api.js";

// Правила времени спеки: Europe/Moscow, пн–пт 10:00–19:00, шаг стартов 30 минут,
// окно записи — 14 календарных дней начиная с завтрашнего.
const workStart = Temporal.PlainTime.from("10:00");
const workEnd = Temporal.PlainTime.from("19:00");
const slotStepMinutes = 30;
const windowDays = 14;
const saturday = 6;

// Занятый интервал [start, end) в наивном времени Europe/Moscow.
export type BusyInterval = { start: Temporal.PlainDateTime; end: Temporal.PlainDateTime };

export function schedulingPolicy(now: Temporal.ZonedDateTime): SchedulingPolicy {
  const days = windowDates(now);
  return {
    timeZone: "Europe/Moscow",
    workingHours: { start: formatTime(workStart), end: formatTime(workEnd) },
    slotStepMinutes,
    bookingWindow: { startDate: days[0].toString(), endDate: days.at(-1)!.toString() },
  };
}

// Свободные старты по дням окна: слот на сетке шага целиком в рабочих часах
// рабочего дня и без строгого пересечения с занятыми интервалами.
export function freeSlots(
  now: Temporal.ZonedDateTime,
  durationMinutes: number,
  busy: BusyInterval[],
): DaySlots[] {
  return windowDates(now).map((date) => ({
    date: date.toString(),
    slots: date.dayOfWeek < saturday ? daySlots(date, durationMinutes, busy) : [],
  }));
}

function daySlots(date: Temporal.PlainDate, durationMinutes: number, busy: BusyInterval[]) {
  const dayEnd = date.toPlainDateTime(workEnd);
  const slots: string[] = [];
  for (
    let start = date.toPlainDateTime(workStart);
    Temporal.PlainDateTime.compare(start.add({ minutes: durationMinutes }), dayEnd) <= 0;
    start = start.add({ minutes: slotStepMinutes })
  ) {
    const end = start.add({ minutes: durationMinutes });
    const overlaps = busy.some(
      (interval) =>
        Temporal.PlainDateTime.compare(start, interval.end) < 0 &&
        Temporal.PlainDateTime.compare(end, interval.start) > 0,
    );
    if (!overlaps) slots.push(formatTime(start.toPlainTime()));
  }
  return slots;
}

function windowDates(now: Temporal.ZonedDateTime) {
  const tomorrow = now.toPlainDate().add({ days: 1 });
  return Array.from({ length: windowDays }, (_, i) => tomorrow.add({ days: i }));
}

function formatTime(time: Temporal.PlainTime) {
  return time.toString({ smallestUnit: "minute" });
}

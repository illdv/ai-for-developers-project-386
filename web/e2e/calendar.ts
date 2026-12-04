import { expect, type Locator } from "@playwright/test";

const months = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
];

// Подпись дня «8 декабря 2026» — так дату называют календарь и таблица владельца.
export function dateLabel(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return `${day} ${months[month - 1]} ${year}`;
}

// Кнопка дня в календаре по подписи «8 декабря 2026».
export function dayButton(calendar: Locator, date: string) {
  return calendar.getByRole("button", { name: dateLabel(date), exact: true });
}

// Окно захватывает не больше двух месяцев: день не виден — листаем в доступную сторону.
export async function showDay(calendar: Locator, date: string) {
  await expect(calendar).toBeVisible();
  const day = dayButton(calendar, date);
  if (!(await day.isVisible())) {
    const next = calendar.getByRole("button", { name: "Следующий месяц" });
    const previous = calendar.getByRole("button", { name: "Предыдущий месяц" });
    await ((await next.isEnabled()) ? next : previous).click();
  }
  await expect(day).toBeVisible();
  return day;
}

// Конец 30-минутного слота.
export function plus30(time: string) {
  const [h, m] = time.split(":").map(Number);
  const end = h * 60 + m + 30;
  return `${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`;
}

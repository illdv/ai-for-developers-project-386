import { expect, test, type Locator } from "@playwright/test";

type Policy = { bookingWindow: { startDate: string; endDate: string } };
type Slots = { days: { date: string; slots: string[] }[] };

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

// Кнопка дня в календаре по подписи «8 декабря 2026».
function dayButton(calendar: Locator, date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return calendar.getByRole("button", { name: `${day} ${months[month - 1]} ${year}`, exact: true });
}

// Окно захватывает не больше двух месяцев: день не виден — листаем в доступную сторону.
async function showDay(calendar: Locator, date: string) {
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
function plus30(time: string) {
  const [h, m] = time.split(":").map(Number);
  const end = h * 60 + m + 30;
  return `${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`;
}

// Даты берём из ответов сервера, а не из часов браузера; сервер общий на прогон,
// поэтому ожидаемые слоты — из ответа, а не константы.
test("гость выбирает доступный день и видит его слоты с интервалом", async ({ page, request }) => {
  const policy = (await (await request.get("/api/scheduling-policy")).json()) as Policy;
  const { days } = (await (await request.get("/api/event-types/30min/slots")).json()) as Slots;
  const open = days.find((d) => d.slots.length > 0)!;
  const closed = days.find((d) => d.slots.length === 0)!;

  await page.goto("/event-types/30min");

  const calendar = page.getByTestId("booking-calendar");
  await expect(dayButton(calendar, policy.bookingWindow.startDate)).toBeVisible();
  await expect(calendar.getByRole("button", { name: "Предыдущий месяц" })).toBeDisabled();

  await expect(await showDay(calendar, closed.date)).toBeDisabled();
  await (await showDay(calendar, open.date)).click();

  const slots = page.getByRole("group", { name: "Свободное время" });
  await expect(slots.getByRole("button")).toHaveText(
    open.slots.map((start) => `${start}–${plus30(start)}`),
  );

  await showDay(calendar, policy.bookingWindow.endDate);
  await expect(calendar.getByRole("button", { name: "Следующий месяц" })).toBeDisabled();
});

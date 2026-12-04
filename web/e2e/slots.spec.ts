import { expect, test } from "@playwright/test";
import { dayButton, plus30, showDay } from "./calendar.js";

type Policy = { bookingWindow: { startDate: string; endDate: string } };
type Slots = { days: { date: string; slots: string[] }[] };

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

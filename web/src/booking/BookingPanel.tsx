import { Alert, Anchor, Button, Loader, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { DatePicker } from "@mantine/dates";
import { useEffect, useState } from "react";
import { Link } from "react-router";

import {
  getSchedulingPolicy,
  listSlots,
  type BookingWindow,
  type DaySlots,
  type EventType,
} from "../client";
import { formatInterval } from "../format";

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ok"; window: BookingWindow; days: DaySlots[] };

// Выбранный слот: дата и старт как есть из ответа слотов — их и отправит бронирование.
type Selection = { date: string; start: string };

// Правая панель страницы записи: календарь окна → слоты дня → (форма бронирования).
// Окно и слоты считает сервер; даты — наивные строки, через Date их не пропускаем.
export function BookingPanel({ eventType }: { eventType: EventType }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [date, setDate] = useState<string | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getSchedulingPolicy({ signal: controller.signal }),
      listSlots({ path: { id: eventType.id }, signal: controller.signal }),
    ]).then(
      ([policy, slots]) => {
        if (policy.data && slots.data)
          setState({
            status: "ok",
            window: policy.data.bookingWindow,
            days: slots.data.days,
          });
        else setState({ status: "error" });
      },
      () => {
        if (!controller.signal.aborted) setState({ status: "error" });
      },
    );
    return () => controller.abort();
  }, [eventType.id]);

  if (state.status === "loading") return <Loader />;
  if (state.status === "error")
    return <Alert color="red">Не удалось загрузить свободное время, обновите страницу</Alert>;

  const slotsByDate = new Map(state.days.map((day) => [day.date, day.slots]));
  if (state.days.every((day) => day.slots.length === 0)) {
    return (
      <Stack align="center" gap="sm" py="xl">
        <Title order={2} size="h3">
          Расписание заполнено
        </Title>
        <Text c="dimmed">На ближайшие две недели свободного времени нет.</Text>
        <Anchor component={Link} to="/">
          Вернуться в каталог
        </Anchor>
      </Stack>
    );
  }

  const daySlots = date ? (slotsByDate.get(date) ?? []) : [];

  return (
    <Stack>
      <Title order={2} size="h4">
        Выберите день
      </Title>
      <DatePicker
        data-testid="booking-calendar"
        value={date}
        onChange={(value) => {
          setDate(value);
          setSelection(null);
        }}
        defaultDate={state.window.startDate}
        minDate={state.window.startDate}
        maxDate={state.window.endDate}
        excludeDate={(day) => (slotsByDate.get(day) ?? []).length === 0}
        hideOutsideDates
        nextLabel="Следующий месяц"
        previousLabel="Предыдущий месяц"
      />
      {date ? (
        <>
          <Title order={2} size="h4">
            Свободное время
          </Title>
          <SimpleGrid cols={2} spacing="xs" role="group" aria-label="Свободное время">
            {daySlots.map((start) => {
              const selected = selection?.date === date && selection.start === start;
              return (
                <Button
                  key={start}
                  variant={selected ? "filled" : "default"}
                  aria-pressed={selected}
                  onClick={() => setSelection({ date, start })}
                >
                  {formatInterval(start, eventType.durationMinutes)}
                </Button>
              );
            })}
          </SimpleGrid>
        </>
      ) : null}
    </Stack>
  );
}

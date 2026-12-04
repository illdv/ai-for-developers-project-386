import {
  Alert,
  Anchor,
  Badge,
  Container,
  Group,
  Loader,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";

import { BookingPanel } from "../booking/BookingPanel";
import { getEventType, type EventType } from "../client";
import { formatDuration } from "../format";

type State =
  | { status: "loading" }
  | { status: "not-found" }
  | { status: "error" }
  | { status: "ok"; eventType: EventType };

// Страница записи — двухпанельный мастер: слева шапка типа,
// справа панель «календарь + слоты дня → форма».
export function BookingPage() {
  const { id = "" } = useParams();
  // Результат помнит, для какого id загружен: при смене маршрута
  // показываем загрузку, пока не придёт ответ для нового id.
  const [loaded, setLoaded] = useState<{ id: string; state: State }>();
  const state: State = loaded?.id === id ? loaded.state : { status: "loading" };

  useEffect(() => {
    const controller = new AbortController();
    getEventType({ path: { id }, signal: controller.signal }).then(
      ({ data, error }) => {
        if (data) setLoaded({ id, state: { status: "ok", eventType: data } });
        else if (error?.error.code === "event_type_not_found")
          setLoaded({ id, state: { status: "not-found" } });
        else setLoaded({ id, state: { status: "error" } });
      },
      () => {
        if (!controller.signal.aborted) setLoaded({ id, state: { status: "error" } });
      },
    );
    return () => controller.abort();
  }, [id]);

  return (
    <Container size="lg" py="xl">
      <Anchor component={Link} to="/">
        ← Каталог
      </Anchor>
      {state.status === "loading" ? <Loader mt="md" /> : null}
      {state.status === "error" ? (
        <Alert color="red" mt="md">
          Не удалось загрузить тип встречи, обновите страницу
        </Alert>
      ) : null}
      {state.status === "not-found" ? (
        <Title order={1} mt="md">
          Тип встречи не найден
        </Title>
      ) : null}
      {state.status === "ok" ? (
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="xl" mt="md">
          <Stack gap="xs">
            <Title order={1}>{state.eventType.title}</Title>
            <Group gap="sm">
              <Text c="dimmed">{formatDuration(state.eventType.durationMinutes)}</Text>
              <Badge variant="light">Europe/Moscow · МСК</Badge>
            </Group>
            {state.eventType.description ? (
              <Text c="dimmed">{state.eventType.description}</Text>
            ) : null}
          </Stack>
          <BookingPanel key={state.eventType.id} eventType={state.eventType} />
        </SimpleGrid>
      ) : null}
    </Container>
  );
}

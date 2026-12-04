import { Alert, Card, Container, Group, Loader, Stack, Text, Title } from "@mantine/core";
import { useEffect, useState } from "react";
import { Link } from "react-router";

import { listEventTypes, type EventType } from "../client";
import { ownerName } from "../data/owner";
import { formatDuration } from "../format";

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ok"; eventTypes: EventType[] };

export function MainPage() {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    listEventTypes({ signal: controller.signal }).then(
      ({ data }) => setState(data ? { status: "ok", eventTypes: data } : { status: "error" }),
      () => {
        if (!controller.signal.aborted) setState({ status: "error" });
      },
    );
    return () => controller.abort();
  }, []);

  return (
    <Container size="sm" py="xl">
      <Title order={1} mb="xl">
        {ownerName}
      </Title>
      {state.status === "loading" ? <Loader /> : null}
      {state.status === "error" ? (
        <Alert color="red">Не удалось загрузить каталог, обновите страницу</Alert>
      ) : null}
      {state.status === "ok" ? (
        <Stack>
          {state.eventTypes.map((type) => (
            <Card
              key={type.id}
              component={Link}
              to={`/event-types/${type.id}`}
              withBorder
              padding="lg"
              radius="md"
            >
              <Group justify="space-between" mb={type.description ? "xs" : 0}>
                <Title order={2} size="h4">
                  {type.title}
                </Title>
                <Text c="dimmed">{formatDuration(type.durationMinutes)}</Text>
              </Group>
              {type.description ? <Text c="dimmed">{type.description}</Text> : null}
            </Card>
          ))}
        </Stack>
      ) : null}
    </Container>
  );
}

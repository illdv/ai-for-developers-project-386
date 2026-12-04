import { Anchor, Box, Container, Group, Text, Title } from "@mantine/core";
import { Link, useParams } from "react-router";

import { eventTypes } from "../data/eventTypes";

// Заглушка страницы записи: шапка типа настоящая, календарь и форма
// бронирования появятся на следующем этапе (см. README.md, сценарий).
export function BookingPage() {
  const { id } = useParams();
  const eventType = eventTypes.find((type) => String(type.id) === id);

  if (!eventType) {
    return (
      <Container size="sm" py="xl">
        <Anchor component={Link} to="/">
          ← Каталог
        </Anchor>
        <Title order={1} mt="md">
          Тип встречи не найден
        </Title>
      </Container>
    );
  }

  return (
    <Container size="sm" py="xl">
      <Anchor component={Link} to="/">
        ← Каталог
      </Anchor>
      <Title order={1} mt="md">
        {eventType?.title ?? ""}
      </Title>
      <Group gap="sm" mt="xs">
        <Text c="dimmed">{eventType?.durationMinutes} мин</Text>
        <Text c="dimmed">·</Text>
        <Text c="dimmed">Europe/Moscow</Text>
      </Group>
      {eventType?.description ? (
        <Text c="dimmed" mt="sm">
          {eventType.description}
        </Text>
      ) : null}
      <Box mt="xl" p="xl" ta="center" c="dimmed" style={{ border: "1px dashed currentColor" }}>
        <Text>Календарь и форма записи появятся на следующем этапе</Text>
      </Box>
    </Container>
  );
}

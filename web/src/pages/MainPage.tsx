import { Card, Container, Group, Stack, Text, Title } from "@mantine/core";
import { Link } from "react-router";

import { eventTypes } from "../data/eventTypes";
import { ownerName } from "../data/owner";

export function MainPage() {
  return (
    <Container size="sm" py="xl">
      <Title order={1} mb="xl">
        {ownerName}
      </Title>
      <Stack>
        {eventTypes.map((type) => (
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
              <Text c="dimmed">{type.durationMinutes} мин</Text>
            </Group>
            {type.description ? <Text c="dimmed">{type.description}</Text> : null}
          </Card>
        ))}
      </Stack>
    </Container>
  );
}

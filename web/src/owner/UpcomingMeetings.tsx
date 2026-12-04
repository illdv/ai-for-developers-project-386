import { Alert, Box, Loader, Stack, Table, Text, Title } from "@mantine/core";
import { useEffect, useState } from "react";

import { listBookings, type Meeting } from "../client";
import { formatDate, formatDuration } from "../format";

type State = { status: "loading" } | { status: "error" } | { status: "ok"; meetings: Meeting[] };

// Предстоящие встречи всех типов: фильтр и порядок задаёт сервер.
export function UpcomingMeetings() {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    listBookings({ signal: controller.signal }).then(
      ({ data }) => setState(data ? { status: "ok", meetings: data } : { status: "error" }),
      () => {
        if (!controller.signal.aborted) setState({ status: "error" });
      },
    );
    return () => controller.abort();
  }, []);

  return (
    <Stack w="100%">
      <Title order={2}>Предстоящие встречи</Title>
      {state.status === "loading" ? <Loader /> : null}
      {state.status === "error" ? (
        <Alert color="red">Не удалось загрузить встречи, обновите страницу</Alert>
      ) : null}
      {state.status === "ok" && state.meetings.length === 0 ? (
        <Box p="xl" ta="center" c="dimmed" style={{ border: "1px dashed currentColor" }}>
          <Text>Предстоящих встреч нет</Text>
          <Text>Когда гость забронирует слот, встреча появится здесь.</Text>
        </Box>
      ) : null}
      {state.status === "ok" && state.meetings.length > 0 ? (
        <Table striped>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Тип</Table.Th>
              <Table.Th>Когда (МСК)</Table.Th>
              <Table.Th>Гость</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {state.meetings.map((meeting) => (
              // Встречи не пересекаются: начало однозначно задаёт строку.
              <Table.Tr key={meeting.start}>
                <Table.Td>
                  <Text fw={700}>{meeting.eventType.title}</Text>
                  <Text fz="xs" c="dimmed">
                    {formatDuration(meeting.eventType.durationMinutes)}
                  </Text>
                </Table.Td>
                <Table.Td>{formatMeetingTime(meeting)}</Table.Td>
                <Table.Td>
                  <Text>{meeting.guestName}</Text>
                  <Text fz="xs" c="dimmed">
                    {meeting.guestEmail}
                  </Text>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      ) : null}
    </Stack>
  );
}

// «8 декабря 2026 · 10:00–10:30» из наивных "YYYY-MM-DDTHH:mm": встреча
// целиком в рабочих часах одного дня.
function formatMeetingTime({ start, end }: Meeting) {
  return `${formatDate(start.slice(0, 10))} · ${start.slice(11)}–${end.slice(11)}`;
}

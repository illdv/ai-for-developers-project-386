export type EventType = {
  id: number;
  title: string;
  description?: string;
  durationMinutes: number;
};

// Статический каталог до появления API: структура повторяет будущий
// GET /api/event-types и заменяется на SDK без правки страниц (ADR-0002).
export const eventTypes: EventType[] = [
  {
    id: 1,
    title: "Вступительный звонок",
    description: "Короткий вступительный звонок, чтобы познакомиться и обсудить задачи.",
    durationMinutes: 30,
  },
  {
    id: 2,
    title: "Встреча на 30 минут",
    durationMinutes: 30,
  },
  {
    id: 3,
    title: "Встреча на 15 минут",
    durationMinutes: 15,
  },
];

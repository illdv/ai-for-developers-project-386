import type { EventType } from "./api.js";

const seedEventTypes: EventType[] = [
  {
    id: "intro",
    title: "Вступительный звонок",
    description: "Короткий вступительный звонок, чтобы познакомиться и обсудить задачи.",
    durationMinutes: 30,
  },
  { id: "30min", title: "Встреча на 30 минут", durationMinutes: 30 },
  { id: "15min", title: "Встреча на 15 минут", durationMinutes: 15 },
];

// Хранение в памяти процесса: перезапуск сбрасывает данные к seed.
// Map сохраняет порядок вставки — это и есть порядок каталога.
export function createStore() {
  const eventTypes = new Map(seedEventTypes.map((type) => [type.id, type]));

  return {
    listEventTypes: () => [...eventTypes.values()],
    findEventType: (id: string) => eventTypes.get(id),
    // false — id занят: типы иммутабельны, существующий не перезаписывается.
    addEventType: (type: EventType) => {
      if (eventTypes.has(type.id)) return false;
      eventTypes.set(type.id, type);
      return true;
    },
  };
}

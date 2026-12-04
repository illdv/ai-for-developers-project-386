export function formatDuration(minutes: number): string {
  return `${minutes} мин`;
}

// Интервал слота «11:00–11:30» по старту "HH:mm" и длительности; слот целиком
// в рабочих часах, через полночь не переходит.
export function formatInterval(start: string, durationMinutes: number): string {
  const [hours, minutes] = start.split(":").map(Number);
  const end = hours * 60 + minutes + durationMinutes;
  return `${start}–${pad(Math.floor(end / 60))}:${pad(end % 60)}`;
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}


export function dateOffset(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}


export function formatDate(value: string | null) {
  if (!value) {
    return "Unscheduled";
  }
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric"
  }).format(new Date(`${value}T12:00:00`));
}


export function daysFromToday(value: string | null) {
  if (!value) {
    return null;
  }
  const oneDayMs = 24 * 60 * 60 * 1000;
  const target = new Date(`${value}T12:00:00`).getTime();
  const today = new Date(`${todayIso()}T12:00:00`).getTime();
  return Math.round((target - today) / oneDayMs);
}


export function duePhrase(value: string | null) {
  const delta = daysFromToday(value);
  if (delta === null) {
    return "No date";
  }
  if (delta < 0) {
    return `${Math.abs(delta)}d overdue`;
  }
  if (delta === 0) {
    return "Today";
  }
  if (delta === 1) {
    return "Tomorrow";
  }
  return `${delta}d out`;
}


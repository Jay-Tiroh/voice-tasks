const DAY_MS = 24 * 60 * 60 * 1000;

const toCalendarDay = (date: Date) =>
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());

export function formatTaskDate(dueAt: string, now = new Date()): string {
  const due = new Date(dueAt);

  if (Number.isNaN(due.getTime())) {
    return "";
  }

  const diffDays = Math.round(
    (toCalendarDay(due) - toCalendarDay(now)) / DAY_MS,
  );

  if (diffDays === 0) {
    return "Today";
  }

  if (diffDays === 1) {
    return "Tomorrow";
  }

  if (diffDays === -1) {
    return "Yesterday";
  }

  return due.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatTaskTime(dueAt: string): string {
  const due = new Date(dueAt);

  if (Number.isNaN(due.getTime())) {
    return "";
  }

  return due.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatTaskSchedule(dueAt: string): string {
  return `${formatTaskDate(dueAt)} · ${formatTaskTime(dueAt)}`;
}

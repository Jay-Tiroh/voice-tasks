const DAY_MS = 24 * 60 * 60 * 1000;

const toCalendarDay = (date: Date) =>
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());

const getDayDiff = (date: Date, now = new Date()) =>
  Math.round((toCalendarDay(date) - toCalendarDay(now)) / DAY_MS);

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function addDays(date: Date, days: number): Date {
  const next = startOfDay(date);

  next.setDate(next.getDate() + days);

  return next;
}

export function addWeeks(date: Date, weeks: number): Date {
  return addDays(date, weeks * 7);
}

export function combineDateAndTime(
  date: Date,
  hour: number,
  minute: number,
): Date {
  const next = startOfDay(date);

  next.setHours(hour, minute, 0, 0);

  return next;
}

export function getNextFullHour(now = new Date()): {
  hour: number;
  minute: number;
} {
  const next = new Date(now);

  next.setMinutes(0, 0, 0);
  next.setHours(next.getHours() + 1);

  return { hour: next.getHours(), minute: 0 };
}

export function formatTimeValue(hour: number, minute: number): string {
  const hour12 = hour % 12 || 12;
  const meridiem = hour < 12 ? "AM" : "PM";

  return `${hour12}:${String(minute).padStart(2, "0")} ${meridiem}`;
}

export function isSameDay(a: Date, b: Date): boolean {
  return getDayDiff(a, b) === 0;
}

export function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

export function getWeekDays(date: Date): Date[] {
  const day = date.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = startOfDay(date);

  monday.setDate(monday.getDate() + mondayOffset);

  return Array.from({ length: 7 }, (_, index) => {
    const next = new Date(monday);

    next.setDate(monday.getDate() + index);

    return next;
  });
}

export function getWeekStart(date: Date): Date {
  return getWeekDays(date)[0] ?? startOfDay(date);
}

export function formatWeekday(date: Date): string {
  return date.toLocaleDateString("en-US", { weekday: "short" });
}

export function formatMonthYear(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

export function formatHeaderDate(date: Date): string {
  const weekday = formatWeekday(date);
  const day = date.getDate();
  const month = date.toLocaleDateString("en-US", { month: "short" });

  return `${weekday}, ${day} ${month}`;
}

export function formatSelectedDayLabel(date: Date, now = new Date()): string {
  const diffDays = getDayDiff(date, now);

  if (diffDays === 0) {
    return "Today";
  }

  if (diffDays === 1) {
    return "Tomorrow";
  }

  if (diffDays === -1) {
    return "Yesterday";
  }

  return formatHeaderDate(date);
}

export function formatTaskDate(dueAt: string | null, now = new Date()): string {
  if (!dueAt) {
    return "";
  }

  const due = new Date(dueAt);

  if (Number.isNaN(due.getTime())) {
    return "";
  }

  const diffDays = getDayDiff(due, now);

  if (diffDays === 0) {
    return "Today";
  }

  if (diffDays === 1) {
    return "Tomorrow";
  }

  if (diffDays === -1) {
    return "Yesterday";
  }

  return due.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatTaskTime(dueAt: string | null): string {
  if (!dueAt) {
    return "";
  }

  const due = new Date(dueAt);

  if (Number.isNaN(due.getTime())) {
    return "";
  }

  return due.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatTaskSchedule(dueAt: string | null): string {
  return `${formatTaskDate(dueAt)} · ${formatTaskTime(dueAt)}`;
}

export function isTaskOverdue(
  dueAt: string | null,
  done = false,
  now = new Date(),
): boolean {
  if (!dueAt || done) {
    return false;
  }

  const due = new Date(dueAt);

  if (Number.isNaN(due.getTime())) {
    return false;
  }

  return getDayDiff(due, now) < 0;
}

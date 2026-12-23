const DAY_MS = 24 * 60 * 60 * 1000;

const toCalendarDay = (date: Date) =>
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());

const getDayDiff = (date: Date, now: Date) =>
  Math.round((toCalendarDay(date) - toCalendarDay(now)) / DAY_MS);

const parseDate = (iso: string): Date | null => {
  const date = new Date(iso);

  return Number.isNaN(date.getTime()) ? null : date;
};

const formatShortDate = (date: Date, now: Date) => {
  const day = date.getDate();
  const month = date.toLocaleDateString("en-US", { month: "short" });

  if (date.getFullYear() !== now.getFullYear()) {
    return `${day} ${month} ${date.getFullYear()}`;
  }

  return `${day} ${month}`;
};

export function formatNoteRelativeDate(
  iso: string,
  now = new Date(),
): string {
  const date = parseDate(iso);

  if (!date) {
    return "";
  }

  const diffDays = getDayDiff(date, now);

  if (diffDays === 0) {
    return "Today";
  }

  if (diffDays === -1) {
    return "Yesterday";
  }

  if (diffDays < -1 && diffDays >= -6) {
    return date.toLocaleDateString("en-US", { weekday: "short" });
  }

  return formatShortDate(date, now);
}

export function formatNoteTimestamp(iso: string, now = new Date()): string {
  const date = parseDate(iso);

  if (!date) {
    return "";
  }

  const relative = formatNoteRelativeDate(iso, now);
  const time = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

  return `${relative}, ${time}`;
}

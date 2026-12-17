import type { TaskScheduleState, TaskTime } from "../types/task.types";
import { addDays, combineDateAndTime, startOfDay } from "./task-date";

export function createTaskSchedule(
  date: Date | null = null,
  time: TaskTime | null = null,
): TaskScheduleState {
  return {
    date,
    time,
    dateAuto: false,
    notice: null,
    openPanel: "none",
  };
}

export function scheduleFromDue(
  dueAt: string | null,
  hasTime: boolean,
): TaskScheduleState {
  if (!dueAt) {
    return createTaskSchedule();
  }

  const due = new Date(dueAt);

  if (Number.isNaN(due.getTime())) {
    return createTaskSchedule();
  }

  return createTaskSchedule(
    startOfDay(due),
    hasTime ? { hour: due.getHours(), minute: due.getMinutes() } : null,
  );
}

export function scheduleToDue(
  schedule: Pick<TaskScheduleState, "date" | "time">,
): { dueAt: string | null; hasTime: boolean } {
  if (!schedule.date) {
    return { dueAt: null, hasTime: false };
  }

  const dueDate = new Date(schedule.date);

  if (schedule.time) {
    dueDate.setHours(schedule.time.hour, schedule.time.minute, 0, 0);

    return { dueAt: dueDate.toISOString(), hasTime: true };
  }

  dueDate.setHours(0, 0, 0, 0);

  return { dueAt: dueDate.toISOString(), hasTime: false };
}

export type ApplyTimeOptions = {
  allowPast?: boolean;
};

export function applyTimeSelection(
  schedule: TaskScheduleState,
  hour: number,
  minute: number,
  { allowPast = false }: ApplyTimeOptions = {},
): TaskScheduleState {
  const now = new Date();
  const currentToday = startOfDay(now);
  const explicitDate =
    schedule.date !== null && !schedule.dateAuto ? schedule.date : null;
  const baseDate = explicitDate ?? currentToday;
  const candidate = combineDateAndTime(baseDate, hour, minute);
  let nextDate = baseDate;
  let notice: string | null = null;
  let nextDateAuto = explicitDate === null;

  if (!allowPast && candidate.getTime() <= now.getTime()) {
    nextDate = addDays(currentToday, 1);
    notice = "That time has already passed — moved to Tomorrow.";
    nextDateAuto = true;
  }

  return {
    ...schedule,
    time: { hour, minute },
    date: nextDate,
    dateAuto: nextDateAuto,
    notice,
  };
}

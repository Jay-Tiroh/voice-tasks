import type { TaskScheduleState, TaskTime } from "../types/task.types";
import { startOfDay } from "./task-date";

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

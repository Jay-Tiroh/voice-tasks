import { z } from "zod";

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const LOCAL_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_TASKS = 40;
const MAX_TITLE_CHARS = 160;

const isValidCalendarDate = (value: string): boolean => {
  const match = ISO_DATE.exec(value);

  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
};

export const extractedTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1)
      .max(MAX_TITLE_CHARS),
    date: z.string().nullable(),
    time: z.string().nullable(),
    priority: z.enum(["low", "medium", "high"]).nullable(),
  })
  .superRefine((task, context) => {
    if (task.date !== null && !isValidCalendarDate(task.date)) {
      context.addIssue({
        code: "custom",
        path: ["date"],
        message: "Date must be a valid YYYY-MM-DD calendar date.",
      });
    }

    if (task.time !== null && !LOCAL_TIME.test(task.time)) {
      context.addIssue({
        code: "custom",
        path: ["time"],
        message: "Time must be a valid 24-hour HH:mm value.",
      });
    }

    if (task.time !== null && task.date === null) {
      context.addIssue({
        code: "custom",
        path: ["time"],
        message: "A time requires a date.",
      });
    }
  });

export const extractedTasksSchema = z.array(extractedTaskSchema).max(MAX_TASKS);

export type ExtractedTask = z.infer<typeof extractedTaskSchema>;

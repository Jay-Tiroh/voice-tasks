import { z } from "zod";

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MAX_TASKS = 40;
const MAX_TITLE_CHARS = 160;
const MAX_NOTE_CHARS = 12000;
const MAX_QUESTIONS = 3;
const MAX_QUESTION_CHARS = 300;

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

export const organizedTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(MAX_TITLE_CHARS),
    date: z.string().nullable(),
  })
  .superRefine((task, context) => {
    if (task.date !== null && !isValidCalendarDate(task.date)) {
      context.addIssue({
        code: "custom",
        path: ["date"],
        message: "Date must be a valid YYYY-MM-DD calendar date.",
      });
    }
  });

export const organizedNoteResponseSchema = z.object({
  title: z.string().trim().min(1).max(MAX_TITLE_CHARS),
  organizedNote: z.string().trim().max(MAX_NOTE_CHARS),
  tasks: z.array(organizedTaskSchema).max(MAX_TASKS),
  questions: z
    .array(z.string().trim().min(1).max(MAX_QUESTION_CHARS))
    .max(MAX_QUESTIONS),
});

export type OrganizedTask = z.infer<typeof organizedTaskSchema>;
export type OrganizedNoteResponse = z.infer<typeof organizedNoteResponseSchema>;

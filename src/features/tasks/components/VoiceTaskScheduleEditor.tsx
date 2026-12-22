import { useEffect, useRef, useState } from "react";

import type { VoiceScheduleEditorProps } from "@/features/voice";

import type { TaskScheduleState } from "../types/task.types";
import { scheduleFromDue, scheduleToDue } from "../utils/task-schedule";
import { TaskSchedulePicker } from "./TaskSchedulePicker";

export function VoiceTaskScheduleEditor({
  dueAt,
  hasTime,
  onChange,
}: VoiceScheduleEditorProps) {
  const [schedule, setSchedule] = useState<TaskScheduleState>(() =>
    scheduleFromDue(dueAt, hasTime),
  );
  const externalRef = useRef({ dueAt, hasTime });

  useEffect(() => {
    if (
      externalRef.current.dueAt === dueAt &&
      externalRef.current.hasTime === hasTime
    ) {
      return;
    }

    externalRef.current = { dueAt, hasTime };
    setSchedule(scheduleFromDue(dueAt, hasTime));
  }, [dueAt, hasTime]);

  const handleChange = (next: TaskScheduleState) => {
    setSchedule(next);

    const due = scheduleToDue(next);

    if (due.dueAt !== dueAt || due.hasTime !== hasTime) {
      externalRef.current = due;
      onChange(due);
    }
  };

  return <TaskSchedulePicker value={schedule} onChange={handleChange} />;
}

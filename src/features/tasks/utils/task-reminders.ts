import {
  reconcileTaskRemindersAsync as reconcileNotificationsForTasksAsync,
} from "@/lib/notifications";

import { tasksRepository } from "../data/tasks.repository";

export function reconcileTaskRemindersOnStartupAsync(): Promise<void> {
  return reconcileNotificationsForTasksAsync(tasksRepository.list());
}

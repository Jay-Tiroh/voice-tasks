import { useLocalSearchParams } from "expo-router";

import { TaskDetailScreen } from "@/features/tasks";

export default function TaskDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const taskId = Array.isArray(id) ? (id[0] ?? "") : (id ?? "");

  return <TaskDetailScreen taskId={taskId} />;
}

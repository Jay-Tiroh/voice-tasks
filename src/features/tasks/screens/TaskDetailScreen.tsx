import { router, useFocusEffect } from "expo-router";
import { ArrowLeft, Trash, WarningCircle } from "phosphor-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCSSVariable } from "uniwind";

import {
  AppText,
  Button,
  Card,
  Checkbox,
  EmptyState,
  HeaderBackdrop,
  IconButton,
  Screen,
  TextField,
} from "@/shared/components/ui";

import { TaskDeleteDialog } from "../components/TaskDeleteDialog";
import { TaskPrioritySelector } from "../components/TaskPrioritySelector";
import { TaskSchedulePicker } from "../components/TaskSchedulePicker";
import { TaskTagsEditor } from "../components/TaskTagsEditor";
import { TimeWheelSheet } from "../components/TimeWheelSheet";
import { tasksRepository } from "../data/tasks.repository";
import { useTasksStore } from "../store/tasks.store";
import type { TaskPriority, TaskScheduleState } from "../types/task.types";
import {
  applyTimeSelection,
  createTaskSchedule,
  scheduleFromDue,
  scheduleToDue,
} from "../utils/task-schedule";

export type TaskDetailScreenProps = {
  taskId: string;
};

export function TaskDetailScreen({ taskId }: TaskDetailScreenProps) {
  const insets = useSafeAreaInsets();
  const tasks = useTasksStore((state) => state.tasks);
  const updateTask = useTasksStore((state) => state.updateTask);
  const deleteTask = useTasksStore((state) => state.deleteTask);
  const task = tasks.some((item) => item.id === taskId)
    ? tasksRepository.get(taskId)
    : undefined;
  const [foreground, muted, danger] = useCSSVariable([
    "--color-foreground",
    "--color-foreground-muted",
    "--color-priority-high",
  ]) as [string, string, string];

  const [title, setTitle] = useState(task?.title ?? "");
  const [notes, setNotes] = useState(task?.notes ?? "");
  const [schedule, setSchedule] = useState<TaskScheduleState>(() =>
    task ? scheduleFromDue(task.dueAt, task.hasTime) : createTaskSchedule(),
  );
  const [priority, setPriority] = useState<TaskPriority>(
    task?.priority ?? "medium",
  );
  const [tags, setTags] = useState<string[]>(task?.tags ?? []);
  const [done, setDone] = useState(task?.done ?? false);
  const [confirmVisible, setConfirmVisible] = useState(false);

  const taskRef = useRef(task);
  const savedRef = useRef(false);
  const deletedRef = useRef(false);

  useEffect(() => {
    taskRef.current = task;
  }, [task]);

  const returnToToday = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  }, []);

  const saveChanges = useCallback(() => {
    if (deletedRef.current || savedRef.current) {
      return;
    }

    const currentTask = taskRef.current;

    if (!currentTask) {
      return;
    }

    savedRef.current = true;
    const trimmedTitle = title.trim();
    const { dueAt, hasTime } = scheduleToDue(schedule);

    updateTask(currentTask.id, {
      title: trimmedTitle.length > 0 ? trimmedTitle : currentTask.title,
      notes: notes.trim(),
      dueAt,
      hasTime,
      priority,
      tags,
      done,
    });
  }, [done, notes, priority, schedule, tags, title, updateTask]);

  const saveRef = useRef(saveChanges);

  useEffect(() => {
    saveRef.current = saveChanges;
  }, [saveChanges]);

  useFocusEffect(
    useCallback(() => {
      return () => {
        saveRef.current();
      };
    }, []),
  );

  const handleBack = () => {
    saveChanges();
    returnToToday();
  };

  const handleDelete = () => {
    const currentTask = taskRef.current;

    deletedRef.current = true;
    setConfirmVisible(false);

    if (currentTask) {
      deleteTask(currentTask.id);
    }

    returnToToday();
  };

  const handleTimeChange = useCallback((hour: number, minute: number) => {
    setSchedule((current) =>
      applyTimeSelection(current, hour, minute, { allowPast: true }),
    );
  }, []);

  const handleCloseTimeSheet = useCallback(() => {
    setSchedule((current) =>
      current.openPanel === "time"
        ? { ...current, openPanel: "none" }
        : current,
    );
  }, []);

  return (
    <View className="flex-1 bg-background">
      <Screen
        scroll
        edges={["left", "right", "bottom"]}
        contentContainerClassName="pb-36"
      >
        <HeaderBackdrop variant="corners" className="pb-0">
          <View className="px-5" style={{ paddingTop: insets.top + 12 }}>
            <View className="h-11 flex-row items-center gap-2">
              <IconButton
                variant="ghost"
                size="touch"
                accessibilityLabel="Save and go back"
                onPress={handleBack}
                icon={<ArrowLeft size={20} color={foreground} weight="bold" />}
              />
              <AppText variant="heading" className="flex-1" numberOfLines={1}>
                Task details
              </AppText>
            </View>
          </View>
        </HeaderBackdrop>

        {task ? (
          <View className="mt-6 gap-5 px-5">
            <TextField
              label="Title"
              value={title}
              onChangeText={setTitle}
              placeholder="What needs doing?"
            />

            <TextField
              label="Notes"
              value={notes}
              onChangeText={setNotes}
              placeholder="Add details..."
              multiline
            />

            <View className="gap-2">
              <AppText variant="label">Schedule</AppText>
              <TaskSchedulePicker
                value={schedule}
                onChange={setSchedule}
                allowPast
                showTimeWheel={false}
              />
            </View>

            <View className="gap-2">
              <AppText variant="label">Priority</AppText>
              <TaskPrioritySelector value={priority} onChange={setPriority} />
            </View>

            <TaskTagsEditor tags={tags} onChange={setTags} />

            <View className="gap-2">
              <AppText variant="label">Status</AppText>
              <Card variant="default" padding="sm" className="pr-4">
                <Checkbox
                  checked={done}
                  onCheckedChange={setDone}
                  label={done ? "Completed" : "Mark as done"}
                />
              </Card>
            </View>

            <Button
              variant="danger"
              size="lg"
              fullWidth
              leftIcon={<Trash size={18} color={danger} weight="bold" />}
              onPress={() => setConfirmVisible(true)}
            >
              Delete task
            </Button>
          </View>
        ) : (
          <EmptyState
            className="mt-16"
            icon={<WarningCircle size={24} color={muted} weight="bold" />}
            title="Task not found"
            description="This task may have already been deleted."
            action={<Button onPress={returnToToday}>Back to Today</Button>}
          />
        )}
      </Screen>

      {task ? (
        <>
          <TimeWheelSheet
            visible={schedule.openPanel === "time" && schedule.time !== null}
            hour={schedule.time?.hour ?? 0}
            minute={schedule.time?.minute ?? 0}
            onChange={handleTimeChange}
            onClose={handleCloseTimeSheet}
          />
          <TaskDeleteDialog
            visible={confirmVisible}
            taskTitle={task.title}
            onCancel={() => setConfirmVisible(false)}
            onConfirm={handleDelete}
          />
        </>
      ) : null}
    </View>
  );
}

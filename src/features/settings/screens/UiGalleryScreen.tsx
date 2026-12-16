import { Ionicons } from "@expo/vector-icons";
import { useState, type ComponentProps } from "react";
import { View } from "react-native";
import { ScopedTheme, useCSSVariable } from "uniwind";

import {
  AppText,
  Button,
  Card,
  Checkbox,
  Chip,
  EmptyState,
  Fab,
  HeaderBackdrop,
  IconButton,
  Screen,
  SectionLabel,
  TaskRow,
  TextField,
  ThemeSwitcher,
  type ButtonVariant,
} from "@/shared/components/ui";

type PanelColors = {
  foreground: string;
  foregroundMuted: string;
  primaryForeground: string;
  priorityHigh: string;
  primary: string;
};

function usePanelColors(): PanelColors {
  const [
    foreground,
    foregroundMuted,
    primaryForeground,
    priorityHigh,
    primary,
  ] = useCSSVariable([
    "--color-foreground",
    "--color-foreground-muted",
    "--color-primary-foreground",
    "--color-priority-high",
    "--color-primary",
  ]) as [string, string, string, string, string];

  return {
    foreground,
    foregroundMuted,
    primaryForeground,
    priorityHigh,
    primary,
  };
}

function getIconColor(variant: ButtonVariant, colors: PanelColors) {
  if (variant === "primary") {
    return colors.primaryForeground;
  }

  if (variant === "danger") {
    return colors.priorityHigh;
  }

  return colors.foreground;
}

type SampleTask = {
  id: string;
  title: string;
  done: boolean;
  icon: ComponentProps<typeof Ionicons>["name"];
};

const INITIAL_TASKS: SampleTask[] = [
  {
    id: "voice-notes",
    title: "Review today's voice notes",
    done: false,
    icon: "mic-outline",
  },
  {
    id: "project-update",
    title: "Send project update",
    done: false,
    icon: "paper-plane-outline",
  },
  {
    id: "dentist",
    title: "Book dentist appointment",
    done: true,
    icon: "calendar-outline",
  },
  {
    id: "tomorrow",
    title: "Plan tomorrow's priorities",
    done: true,
    icon: "checkmark-circle-outline",
  },
];

function HomeSample() {
  const colors = usePanelColors();
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const remaining = tasks.filter((task) => !task.done).length;

  const toggleTask = (id: string, done: boolean) => {
    setTasks((current) =>
      current.map((task) => (task.id === id ? { ...task, done } : task)),
    );
  };

  const renderTask = (task: SampleTask) => (
    <TaskRow
      key={task.id}
      title={task.title}
      done={task.done}
      onCheckedChange={(done) => toggleTask(task.id, done)}
      rightIcon={
        <Ionicons name={task.icon} size={20} color={colors.foregroundMuted} />
      }
    />
  );

  return (
    <View className="relative overflow-hidden rounded-3xl bg-background shadow-sm">
      <HeaderBackdrop className="px-5 pb-5 pt-4">
        <View className="gap-1">
          <AppText variant="title">Good afternoon</AppText>
          <AppText tone="muted">{remaining} tasks left for today</AppText>
        </View>
      </HeaderBackdrop>
      <View className="gap-3 px-5 pb-24 pt-2">
        <SectionLabel>Today</SectionLabel>
        {tasks.slice(0, 2).map(renderTask)}
        <SectionLabel>Later</SectionLabel>
        {tasks.slice(2).map(renderTask)}
      </View>
      <Fab
        className="absolute bottom-4 right-4"
        accessibilityLabel="Record a task"
        icon={<Ionicons name="mic" size={22} color={colors.primary} />}
      />
    </View>
  );
}

function GalleryPanel({ label }: { label: string }) {
  const colors = usePanelColors();
  const [chipOn, setChipOn] = useState(true);
  const [chipOff, setChipOff] = useState(false);
  const [checked, setChecked] = useState(true);
  const [unchecked, setUnchecked] = useState(false);

  const variants: ButtonVariant[] = ["primary", "secondary", "ghost", "danger"];

  return (
    <View className="gap-6 rounded-3xl bg-background p-4 shadow-sm">
      <View className="flex-row flex-wrap items-center justify-between gap-3">
        <AppText variant="title">{label} theme</AppText>
        <ThemeSwitcher />
      </View>
      <View className="gap-3">
        <AppText variant="label" tone="muted">
          Sample home screen
        </AppText>
        <HomeSample />
      </View>

      <View className="gap-2">
        <AppText variant="label" tone="muted">
          AppText — variants
        </AppText>
        <AppText variant="display">Display</AppText>
        <AppText variant="title">Title</AppText>
        <AppText variant="heading">Heading</AppText>
        <AppText variant="body">Body copy for voice-first tasks.</AppText>
        <AppText variant="label">Label</AppText>
        <AppText variant="caption">Caption text</AppText>

        <View className="flex-row flex-wrap gap-3 pt-2">
          <AppText tone="default">Default tone</AppText>
          <AppText tone="muted">Muted tone</AppText>
          <AppText tone="primary">Primary tone</AppText>
          <AppText tone="danger">Danger tone</AppText>
        </View>
      </View>

      <View className="gap-3">
        <AppText variant="label" tone="muted">
          Button — variants
        </AppText>
        <View className="flex-row flex-wrap items-center gap-2">
          {variants.map((variant) => (
            <Button key={variant} variant={variant}>
              {variant}
            </Button>
          ))}
        </View>

        <AppText variant="label" tone="muted">
          Button — sizes
        </AppText>
        <View className="flex-row flex-wrap items-center gap-2">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
        </View>

        <AppText variant="label" tone="muted">
          Button — icons and full width
        </AppText>
        <View className="flex-row flex-wrap items-center gap-2">
          <Button
            leftIcon={
              <Ionicons name="mic" size={18} color={colors.primaryForeground} />
            }
          >
            Record
          </Button>
          <Button
            variant="secondary"
            rightIcon={
              <Ionicons
                name="arrow-forward"
                size={18}
                color={colors.foreground}
              />
            }
          >
            Continue
          </Button>
        </View>
        <Button
          fullWidth
          leftIcon={
            <Ionicons name="add" size={20} color={colors.primaryForeground} />
          }
        >
          Full width button
        </Button>

        <AppText variant="label" tone="muted">
          Button — active (selected)
        </AppText>
        <View className="flex-row flex-wrap items-center gap-2">
          {variants.map((variant) => (
            <Button key={variant} variant={variant} active>
              {variant}
            </Button>
          ))}
        </View>

        <AppText variant="label" tone="muted">
          Button — loading
        </AppText>
        <View className="flex-row flex-wrap items-center gap-2">
          {variants.map((variant) => (
            <Button key={variant} variant={variant} loading>
              {variant}
            </Button>
          ))}
        </View>

        <AppText variant="label" tone="muted">
          Button — disabled
        </AppText>
        <View className="flex-row flex-wrap items-center gap-2">
          {variants.map((variant) => (
            <Button key={variant} variant={variant} disabled>
              {variant}
            </Button>
          ))}
        </View>
      </View>

      <View className="gap-3">
        <AppText variant="label" tone="muted">
          IconButton — variants and states
        </AppText>
        <View className="flex-row flex-wrap items-center gap-2">
          {variants.map((variant) => (
            <IconButton
              key={variant}
              variant={variant}
              accessibilityLabel={`${variant} star`}
              icon={
                <Ionicons
                  name="star"
                  size={18}
                  color={getIconColor(variant, colors)}
                />
              }
            />
          ))}
        </View>
        <View className="flex-row flex-wrap items-center gap-2">
          <IconButton
            accessibilityLabel="Active star"
            active
            icon={<Ionicons name="star" size={18} color={colors.foreground} />}
          />
          <IconButton
            accessibilityLabel="Loading star"
            loading
            icon={<Ionicons name="star" size={18} color={colors.foreground} />}
          />
          <IconButton
            accessibilityLabel="Disabled star"
            disabled
            icon={
              <Ionicons name="star" size={18} color={colors.foregroundMuted} />
            }
          />
        </View>
      </View>

      <View className="gap-3">
        <AppText variant="label" tone="muted">
          Fab
        </AppText>
        <View className="flex-row items-center gap-4">
          <Fab
            accessibilityLabel="Record voice note"
            icon={<Ionicons name="mic" size={22} color={colors.primary} />}
          />
          <Fab
            accessibilityLabel="Record voice note disabled"
            disabled
            icon={
              <Ionicons name="mic" size={22} color={colors.foregroundMuted} />
            }
          />
        </View>
      </View>

      <View className="gap-3">
        <AppText variant="label" tone="muted">
          TextField — states
        </AppText>
        <TextField label="Default field" placeholder="Placeholder text" />
        <TextField
          label="Task title"
          helper="Keep it short and actionable."
          placeholder="e.g. Call the dentist"
        />
        <TextField
          label="Error field"
          error="Enter a task title before saving."
          placeholder="Required"
        />
        <TextField
          label="With icons"
          placeholder="Search or dictate"
          leftIcon={
            <Ionicons
              name="search-outline"
              size={20}
              color={colors.foregroundMuted}
            />
          }
          rightIcon={
            <Ionicons
              name="mic-outline"
              size={20}
              color={colors.foregroundMuted}
            />
          }
        />
        <TextField
          label="Disabled field"
          helper="This field cannot be edited."
          value="Read only"
          disabled
        />
        <TextField
          label="Multiline field"
          helper="Notes can span multiple lines."
          placeholder="Add details..."
          multiline
        />
      </View>

      <View className="gap-3">
        <AppText variant="label" tone="muted">
          Chip — selectable
        </AppText>
        <View className="flex-row flex-wrap items-center gap-2">
          <Chip
            selected={chipOn}
            onSelectedChange={setChipOn}
            accessibilityLabel="Today filter"
          >
            Today
          </Chip>
          <Chip
            selected={chipOff}
            onSelectedChange={setChipOff}
            accessibilityLabel="Completed filter"
          >
            Completed
          </Chip>
          <Chip selected disabled>
            Disabled selected
          </Chip>
          <Chip disabled>Disabled</Chip>
        </View>
      </View>

      <View className="gap-3">
        <AppText variant="label" tone="muted">
          Checkbox — states
        </AppText>
        <Checkbox
          checked={checked}
          onCheckedChange={setChecked}
          label="Done task"
        />
        <Checkbox
          checked={unchecked}
          onCheckedChange={setUnchecked}
          label="Open task"
        />
        <Checkbox checked disabled label="Disabled done task" />
        <Checkbox checked={false} disabled label="Disabled open task" />
      </View>

      <View className="gap-3">
        <AppText variant="label" tone="muted">
          Card — variants and padding
        </AppText>
        <Card variant="default" padding="md">
          <AppText variant="heading">Default card</AppText>
          <AppText tone="muted">Surface card with medium padding.</AppText>
        </Card>
        <Card variant="muted" padding="sm">
          <AppText variant="label">Muted card</AppText>
          <AppText variant="caption" tone="muted">
            Small padding
          </AppText>
        </Card>
        <Card variant="default" padding="lg">
          <AppText variant="heading">Large card</AppText>
          <AppText tone="muted">Large padding</AppText>
        </Card>
      </View>

      <View className="gap-3">
        <AppText variant="label" tone="muted">
          EmptyState
        </AppText>
        <Card variant="default" padding="none">
          <EmptyState
            icon={
              <Ionicons
                name="list-outline"
                size={24}
                color={colors.foregroundMuted}
              />
            }
            title="No tasks yet"
            description="Tap the record button and say what you need to do."
            action={<Button size="sm">Add a task</Button>}
          />
        </Card>
      </View>

      <View className="gap-1">
        <AppText variant="label" tone="muted">
          Screen
        </AppText>
        <AppText variant="caption" tone="muted">
          This gallery is wrapped in Screen with scroll and all safe-area edges.
        </AppText>
      </View>
    </View>
  );
}

export function UiGalleryScreen() {
  return (
    <Screen scroll contentContainerClassName="gap-6 p-4">
      <AppText variant="title">UI Gallery</AppText>
      <ScopedTheme theme="light">
        <GalleryPanel label="Light" />
      </ScopedTheme>
      <ScopedTheme theme="dark">
        <GalleryPanel label="Dark" />
      </ScopedTheme>
    </Screen>
  );
}

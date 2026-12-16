import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { View } from "react-native";
import { useCSSVariable } from "uniwind";

import { useThemePreference } from "@/core/theme";
import {
  AppText,
  Button,
  Card,
  Checkbox,
  Chip,
  EmptyState,
  Fab,
  IconButton,
  Screen,
  TextField,
  type ButtonVariant,
} from "@/shared/components/ui";

type PanelColors = {
  foreground: string;
  foregroundMuted: string;
  primaryForeground: string;
};

function usePanelColors(): PanelColors {
  const [foreground, foregroundMuted, primaryForeground] = useCSSVariable([
    "--color-foreground",
    "--color-foreground-muted",
    "--color-primary-foreground",
  ]) as [string, string, string];

  return { foreground, foregroundMuted, primaryForeground };
}

function getIconColor(variant: ButtonVariant, colors: PanelColors) {
  if (variant === "primary" || variant === "danger") {
    return colors.primaryForeground;
  }

  return colors.foreground;
}

export function HomeScreen() {
  const { preference, setPreference } = useThemePreference();
  const colors = usePanelColors();
  const [pressCount, setPressCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [showError, setShowError] = useState(false);
  const [chipToday, setChipToday] = useState(true);
  const [chipCompleted, setChipCompleted] = useState(false);
  const [checked, setChecked] = useState(true);
  const [unchecked, setUnchecked] = useState(false);

  const variants: ButtonVariant[] = [
    "primary",
    "secondary",
    "outline",
    "ghost",
    "danger",
  ];

  const recordPress = () => setPressCount((count) => count + 1);

  const handleDelayedSave = () => {
    if (loading) {
      return;
    }

    setLoading(true);
    setTimeout(() => setLoading(false), 1500);
  };

  const handleTitleChange = (value: string) => {
    setTaskTitle(value);

    if (showError && value.trim().length > 0) {
      setShowError(false);
    }
  };

  return (
    <Screen
      scroll
      edges={["bottom", "left", "right"]}
      contentContainerClassName="gap-6 p-4"
    >
      <View className="gap-1">
        <AppText variant="display">Voice Tasks</AppText>
        <AppText tone="muted">Shared UI component playground</AppText>
      </View>

      <Card variant="muted" padding="md">
        <View className="gap-3">
          <AppText variant="label" tone="muted">
            Theme preference ({preference})
          </AppText>
          <View className="flex-row flex-wrap gap-2">
            {(["system", "light", "dark"] as const).map((option) => (
              <Chip
                key={option}
                selected={preference === option}
                onPress={() => setPreference(option)}
              >
                {option}
              </Chip>
            ))}
          </View>
        </View>
      </Card>

      <View className="gap-2">
        <AppText variant="label" tone="muted">
          AppText
        </AppText>
        <AppText variant="display">Display</AppText>
        <AppText variant="title">Title</AppText>
        <AppText variant="heading">Heading</AppText>
        <AppText variant="body">Body copy for a voice-first task.</AppText>
        <AppText variant="label">Label</AppText>
        <AppText variant="caption">Caption text</AppText>
        <View className="flex-row flex-wrap gap-3 pt-1">
          <AppText tone="default">Default</AppText>
          <AppText tone="muted">Muted</AppText>
          <AppText tone="primary">Primary</AppText>
          <AppText tone="danger">Danger</AppText>
        </View>
      </View>

      <View className="gap-3">
        <AppText variant="label" tone="muted">
          Buttons and states
        </AppText>
        <View className="flex-row flex-wrap items-center gap-2">
          {variants.map((variant) => (
            <Button
              key={variant}
              variant={variant}
              disabled={disabled}
              onPress={recordPress}
            >
              {variant}
            </Button>
          ))}
        </View>

        <View className="flex-row flex-wrap items-center gap-2">
          <Button size="sm" onPress={recordPress} disabled={disabled}>
            Small
          </Button>
          <Button
            leftIcon={
              <Ionicons name="mic" size={18} color={colors.primaryForeground} />
            }
            onPress={recordPress}
            disabled={disabled}
          >
            Record
          </Button>
          <Button
            variant="outline"
            rightIcon={
              <Ionicons
                name="arrow-forward"
                size={18}
                color={colors.foreground}
              />
            }
            onPress={recordPress}
            disabled={disabled}
          >
            Continue
          </Button>
        </View>

        <View className="flex-row flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            active={active}
            onPress={() => setActive((value) => !value)}
          >
            {active ? "Active (selected)" : "Toggle active"}
          </Button>
          <Button
            loading={loading}
            disabled={disabled}
            onPress={handleDelayedSave}
          >
            Save (1.5s loading)
          </Button>
          <Button variant="danger" disabled>
            Disabled
          </Button>
        </View>

        <Button fullWidth onPress={recordPress} disabled={disabled}>
          Full width button
        </Button>

        <Checkbox
          checked={disabled}
          onCheckedChange={setDisabled}
          label="Disable sample buttons"
        />

        <AppText variant="caption" tone="muted">
          Button presses: {pressCount}
        </AppText>
      </View>

      <View className="gap-3">
        <AppText variant="label" tone="muted">
          IconButton and Fab
        </AppText>
        <View className="flex-row flex-wrap items-center gap-2">
          {variants.map((variant) => (
            <IconButton
              key={variant}
              variant={variant}
              accessibilityLabel={`${variant} action`}
              onPress={recordPress}
              disabled={disabled}
              icon={
                <Ionicons
                  name="star"
                  size={20}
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
            onPress={recordPress}
            disabled={disabled}
            icon={
              <Ionicons
                name="star"
                size={20}
                color={colors.primaryForeground}
              />
            }
          />
          <IconButton
            accessibilityLabel="Loading icon button"
            loading
            icon={
              <Ionicons
                name="star"
                size={20}
                color={colors.primaryForeground}
              />
            }
          />
          <IconButton
            accessibilityLabel="Disabled icon button"
            disabled
            icon={
              <Ionicons
                name="star"
                size={20}
                color={colors.primaryForeground}
              />
            }
          />
        </View>
        <View className="flex-row items-center gap-4">
          <Fab
            accessibilityLabel="Record voice task"
            onPress={recordPress}
            icon={
              <Ionicons name="mic" size={26} color={colors.primaryForeground} />
            }
          />
          <Fab
            accessibilityLabel="Disabled record button"
            disabled
            icon={
              <Ionicons name="mic" size={26} color={colors.primaryForeground} />
            }
          />
        </View>
      </View>

      <View className="gap-3">
        <AppText variant="label" tone="muted">
          TextField
        </AppText>
        <TextField
          label="Task title"
          value={taskTitle}
          onChangeText={handleTitleChange}
          helper="Type a title and press Validate, or validate while empty to see the error."
          error={
            showError && taskTitle.trim().length === 0
              ? "Enter a task title before saving."
              : undefined
          }
          placeholder="e.g. Call the dentist"
          leftIcon={
            <Ionicons
              name="create-outline"
              size={20}
              color={colors.foregroundMuted}
            />
          }
        />
        <Button size="sm" variant="outline" onPress={() => setShowError(true)}>
          Validate title
        </Button>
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
          value="Read only"
          helper="Disabled input state."
          disabled
        />
        <TextField
          label="Task notes"
          placeholder="Add details..."
          helper="Multiline input state."
          multiline
        />
      </View>

      <View className="gap-3">
        <AppText variant="label" tone="muted">
          Chip
        </AppText>
        <View className="flex-row flex-wrap items-center gap-2">
          <Chip selected={chipToday} onSelectedChange={setChipToday}>
            Today
          </Chip>
          <Chip selected={chipCompleted} onSelectedChange={setChipCompleted}>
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
          Checkbox
        </AppText>
        <Checkbox
          checked={checked}
          onCheckedChange={setChecked}
          label="Checked task"
        />
        <Checkbox
          checked={unchecked}
          onCheckedChange={setUnchecked}
          label="Unchecked task"
        />
        <Checkbox checked disabled label="Disabled checked" />
        <Checkbox checked={false} disabled label="Disabled unchecked" />
      </View>

      <View className="gap-3">
        <AppText variant="label" tone="muted">
          Card and EmptyState
        </AppText>
        <Card variant="default" padding="md">
          <View className="gap-1">
            <AppText variant="heading">Default card</AppText>
            <AppText tone="muted">Card content with medium padding.</AppText>
          </View>
        </Card>
        <Card variant="muted" padding="sm">
          <AppText variant="label">Muted card</AppText>
        </Card>
        <Card variant="outlined" padding="none">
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
            action={
              <Button size="sm" onPress={recordPress}>
                Add a task
              </Button>
            }
          />
        </Card>
      </View>
    </Screen>
  );
}

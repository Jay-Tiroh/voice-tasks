import type { Task } from "@/features/tasks";
import type { VoiceDraft } from "@/features/voice";

type TaskSignatureInput = {
  title: string;
  dueAt: string | null;
  hasTime: boolean;
};

const normalizeTitle = (title: string) =>
  title.trim().replace(/\s+/g, " ").toLowerCase();

export function getTaskSignature(input: TaskSignatureInput): string {
  const hasTime = input.dueAt !== null && input.hasTime ? "1" : "0";

  return `${normalizeTitle(input.title)}|${input.dueAt ?? ""}|${hasTime}`;
}

export function getExistingTaskSignatures(
  tasks: Task[],
  noteId: string | null,
): Set<string> {
  if (!noteId) {
    return new Set();
  }

  return new Set(
    tasks
      .filter((task) => task.noteId === noteId)
      .map((task) =>
        getTaskSignature({
          title: task.title,
          dueAt: task.dueAt,
          hasTime: task.hasTime,
        }),
      ),
  );
}

export function filterNewDrafts(
  drafts: VoiceDraft[],
  existingSignatures: ReadonlySet<string>,
): VoiceDraft[] {
  return drafts.filter(
    (draft) => !existingSignatures.has(getTaskSignature(draft)),
  );
}

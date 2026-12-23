import { useLocalSearchParams } from "expo-router";

import { NoteEditorScreen } from "@/features/notes";

export default function NoteEditorRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const noteId = Array.isArray(id) ? (id[0] ?? "") : (id ?? "");

  return <NoteEditorScreen noteId={noteId} />;
}

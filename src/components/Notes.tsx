import { useState } from "react";
import type { Note } from "@/api/notes";
import { Button } from "./ui/button";

interface NoteFormProps {
  /** Resolves to false when the note could not be saved. */
  onCreateNote: (title: string, content: string) => Promise<boolean>;
}

export function NoteForm({ onCreateNote }: NoteFormProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const title = String(formData.get("title") ?? "").trim();
    const content = String(formData.get("content") ?? "");

    if (!title) return;

    setIsSaving(true);
    setHasFailed(false);
    const isSaved = await onCreateNote(title, content);
    if (isSaved) form.reset();
    setHasFailed(!isSaved);
    setIsSaving(false);
  };

  return (
    <form
      aria-label="New note"
      className="rounded-lg border bg-muted p-5 sm:p-6"
      onSubmit={onSubmit}
    >
      <label className="block text-sm font-medium" htmlFor="note-title">
        Title
      </label>
      <input id="note-title" name="title" className="field mt-1.5" disabled={isSaving} required autoComplete="off" />

      <label className="mt-4 block text-sm font-medium" htmlFor="note-content">
        Content (optional)
      </label>
      <textarea id="note-content" name="content" className="field mt-1.5" rows={2} disabled={isSaving} autoComplete="off" />

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={isSaving}>
          {isSaving ? "Saving..." : "Add note"}
        </Button>
        {hasFailed ? (
          <p role="alert" className="text-sm text-destructive">
            We could not save the note. Your text is still here, try again.
          </p>
        ) : null}
      </div>
    </form>
  );
}

export function NoteList({ notes }: { notes: Note[] }) {
  if (notes.length === 0) {
    return <p className="border-l-2 border-primary py-1 pl-4 text-muted-foreground">No notes yet. Add your first one.</p>;
  }

  return (
    <ul className="divide-y border-y">
      {notes.map((note) => (
        <li key={note.id} className="grid gap-1 py-4 sm:grid-cols-[1fr_auto] sm:gap-6">
          <div className="min-w-0">
            <h3 className="font-medium break-words">{note.title}</h3>
            {note.content ? (
              <p className="mt-1 break-words whitespace-pre-wrap text-muted-foreground">{note.content}</p>
            ) : null}
          </div>
          {note.createdAt ? (
            <time dateTime={note.createdAt} className="font-mono text-xs text-muted-foreground sm:pt-1">
              {new Date(note.createdAt).toLocaleString()}
            </time>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

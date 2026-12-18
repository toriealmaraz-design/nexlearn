"use client";

import { useEffect, useRef, useState } from "react";

export default function LessonNotes({ chapterId }: { chapterId: string }) {
  const storageKey = `tld-lesson-note:${chapterId}`;
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);
  const savedTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    try {
      setNote(localStorage.getItem(storageKey) || "");
    } catch {
      /* Storage may be unavailable. */
    }
  }, [storageKey]);

  function updateNote(value: string) {
    setNote(value);
    try {
      localStorage.setItem(storageKey, value);
      setSaved(true);
      window.clearTimeout(savedTimer.current);
      savedTimer.current = window.setTimeout(() => setSaved(false), 1400);
    } catch {
      /* Storage may be unavailable. */
    }
  }

  return (
    <details className="mb-8 rounded-xl border border-[var(--line)] bg-[var(--glass)] p-4">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium">
        <span>Notes for this section</span>
        <span className="text-xs font-normal text-[var(--muted-2)]">{note.trim() ? `${note.trim().length} chars` : "Saved in this browser"}</span>
      </summary>
      <textarea
        value={note}
        onChange={(event) => updateNote(event.target.value)}
        rows={5}
        placeholder="Jot down a prompt, a bug, or what you want to try next…"
        aria-label="Notes for this section"
        className="mt-4 w-full rounded-lg border border-[var(--line-strong)] bg-white/5 p-3 text-sm leading-6 text-[var(--foreground)] outline-none placeholder:text-[var(--muted-2)] focus:border-[var(--accent)]"
      />
      <div className="mt-2 flex items-center justify-between gap-3 text-xs text-[var(--muted-2)]">
        <span>{saved ? "Saved locally" : "Only this browser can read these notes"}</span>
        <button
          type="button"
          onClick={() => updateNote("")}
          className="underline underline-offset-4 transition hover:text-[var(--accent)]"
        >
          Clear
        </button>
      </div>
    </details>
  );
}

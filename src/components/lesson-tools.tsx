"use client";

import { useEffect, useState } from "react";

type TextSize = "sm" | "md" | "lg";

const isTextSize = (value: string | null): value is TextSize =>
  value === "sm" || value === "md" || value === "lg";

export default function LessonTools() {
  const [textSize, setTextSize] = useState<TextSize>("md");
  const [focusMode, setFocusMode] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("tld-lesson-text-size");
      if (isTextSize(saved)) setTextSize(saved);
    } catch {
      /* Storage may be unavailable. */
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.lessonText = textSize;
    try {
      localStorage.setItem("tld-lesson-text-size", textSize);
    } catch {
      /* Storage may be unavailable. */
    }
  }, [textSize]);

  useEffect(() => {
    document.documentElement.dataset.lessonFocus = String(focusMode);
    return () => {
      delete document.documentElement.dataset.lessonFocus;
    };
  }, [focusMode]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFocusMode(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const sizes: TextSize[] = ["sm", "md", "lg"];

  return (
    <div className="lesson-tools mb-6 flex flex-wrap items-center gap-2 text-xs">
      <span className="mr-1 text-[var(--muted-2)]">Reading tools</span>
      <div className="flex overflow-hidden rounded-full border border-[var(--line-strong)]" role="group" aria-label="Text size">
        {sizes.map((size) => (
          <button
            key={size}
            type="button"
            onClick={() => setTextSize(size)}
            aria-pressed={textSize === size}
            aria-label={`${size === "sm" ? "Small" : size === "md" ? "Medium" : "Large"} text`}
            className={`min-w-9 px-3 py-1.5 font-semibold transition ${textSize === size ? "bg-[rgba(93,240,168,.14)] text-[var(--accent)]" : "text-[var(--muted)] hover:text-[var(--foreground)]"}`}
          >
            {size === "sm" ? "A−" : size === "md" ? "A" : "A+"}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setFocusMode((current) => !current)}
        aria-pressed={focusMode}
        className="rounded-full border border-[var(--line-strong)] px-3 py-1.5 font-medium text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] aria-pressed:border-[var(--accent)] aria-pressed:text-[var(--accent)]"
      >
        {focusMode ? "Exit focus" : "Focus mode"}
      </button>
      <button
        type="button"
        onClick={() => void copyLink()}
        className="rounded-full border border-[var(--line-strong)] px-3 py-1.5 font-medium text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
      >
        {copied ? "Link copied" : "Copy section link"}
      </button>
    </div>
  );
}

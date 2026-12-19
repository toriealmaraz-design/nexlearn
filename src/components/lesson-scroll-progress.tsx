"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useSearchParams } from "next/navigation";
import { useRouter } from "next/navigation";

export default function LessonScrollProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [progress, setProgress] = useState(0);
  const chapterId = searchParams.get("chapter");

  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    // Auto-save progress on page unload
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (chapterId && typeof window !== "undefined") {
        void saveProgressToStorage(chapterId, Math.round(progress));
      }
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [chapterId, progress]);

  return (
    <div
      className="fixed inset-x-0 top-0 z-[100] h-1 bg-white/5"
      role="progressbar"
      aria-label="Lesson reading progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress)}
    >
      <div
        className="h-full bg-[var(--accent)] transition-[width] duration-150 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

async function saveProgressToStorage(chapterId: string, progressPercent: number) {
  try {
    // Store in localStorage for persistence across sessions
    const data = JSON.parse(localStorage.getItem("nexlearn_progress") || "{}");
    data[chapterId] = progressPercent;
    localStorage.setItem("nexlearn_progress", JSON.stringify(data));
  } catch (e) {
    console.warn("Could not save progress", e);
  }
}

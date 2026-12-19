import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { users, lessons, tracks, userProgress, chapters } from "@/lib/schema";
import type { Session } from "next-auth";
import LessonScrollProgress from "@/components/lesson-scroll-progress";
import LessonTools from "@/components/lesson-tools";

export default function MyCoursesPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-16 text-sm text-[var(--muted)]">Loading my courses…</div>}>
      <MyCoursesContent />
    </Suspense>
  );
}

async function MyCoursesContent() {
  await connection();
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <h1 className="mb-4 text-2xl font-bold">Sign in to track progress</h1>
        <p className="text-[var(--muted)]">Sign in to save your progress across devices and resume where you left off.</p>
        <a href="/login?callbackUrl=/my-courses" className="inline-block mt-6 rounded-full border border-[var(--accent)] px-5 text-sm font-medium text-[var(--accent-ink)] transition hover:bg-[var(--accent-2)]">
          Sign in
        </a>
      </div>
    );
  }

  // Get user's completed chapters - userProgress tracks chapter completion
  const userProgressRows = await db
    .select({
      chapterId: userProgress.chapterId,
      completed: userProgress.completed,
    })
    .from(userProgress)
    .where(eq(userProgress.userId, userId));

  // Build a map of completed chapters
  const completedChapters = new Set<string>();
  userProgressRows.forEach((row) => {
    if (row.chapterId) {
      completedChapters.add(row.chapterId);
    }
  });

  // Get all published lessons with their chapter data
  const allLessons = await db
    .select({
      id: lessons.id,
      title: lessons.title,
      trackId: lessons.trackId,
      isFree: lessons.isFree,
      price: lessons.price,
    })
    .from(lessons)
    .where(eq(lessons.isPublished, true))
    .orderBy(lessons.orderIndex);

  // Get all tracks
  const allTracks = await db.select().from(tracks).orderBy(tracks.orderIndex);

  // Pre-compute chapter data for each lesson
  const lessonChapterData = await Promise.all(
    allLessons.map(async (lesson) => {
      const chaptersForLesson = await db
        .select({
          id: chapters.id,
          isFree: chapters.isFree,
          price: chapters.price,
        })
        .from(chapters)
        .where(eq(chapters.lessonId, lesson.id))
        .orderBy(chapters.orderIndex);

      const totalChapters = chaptersForLesson.length;
      const completedCount = completedChapters.size; // This counts ALL completed chapters, not per-lesson
      const progressPercent = totalChapters > 0 ? Math.round((completedCount / totalChapters) * 100) : 0;

      return {
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        totalChapters,
        completedCount,
        progressPercent,
        chapters: chaptersForLesson,
      };
    })
  );

  // Group lessons by track with progress
  const tracksWithProgress = allTracks.map((track) => {
    const trackLessons = allLessons
      .filter((lesson) => lesson.trackId === track.id)
      .map((lesson) => {
        const chapterData = lessonChapterData.find((cd) => cd.lessonId === lesson.id);
        if (!chapterData) return null;

        return {
          lessonTitle: chapterData.lessonTitle,
          totalChapters: chapterData.totalChapters,
          completedCount: chapterData.completedCount,
          progressPercent: chapterData.progressPercent,
          chapters: chapterData.chapters,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    return {
      track,
      lessons: trackLessons,
    };
  }).filter((item) => item.lessons.length > 0);

  if (tracksWithProgress.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center">
        <p className="text-[var(--muted)]">No courses in progress yet.</p>
        <p className="mt-4 text-[var(--muted-2)]">Enroll in tracks to start learning and track your progress.</p>
        <a href="/tracks" className="inline-block mt-6 rounded-full border border-[var(--accent)] px-5 text-sm font-medium text-[var(--accent-ink)] transition hover:bg-[var(--accent-2)]">
          Browse tracks
        </a>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <nav aria-label="Breadcrumb" className="mb-8">
        <ol className="flex flex-col sm:flex-row gap-2">
          <li>
            <Link href="/" className="text-[var(--muted)] hover:text-[var(--foreground)]">Home</Link>
          </li>
          <li>
            <span className="text-[var(--foreground)]">My Courses</span>
          </li>
        </ol>
      </nav>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {tracksWithProgress.map(({ track, lessons }) => (
          <div
            key={track.id}
            className="rounded-2xl border border-[var(--line)] bg-[var(--glass)] p-6 hover:border-[rgba(93,240,168,.38)] hover:bg-[var(--glass-2)] transition"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold tracking-tight text-[var(--foreground)]">
                {track.title}
              </h3>
              {track.isFree ? (
                <span className="text-xs font-medium text-[var(--accent)] bg-[var(--accent-ink)] px-2 py-1 rounded">Free</span>
              ) : (
                <span className="text-xs font-medium text-[var(--accent-2)] bg-[var(--accent-ink)] px-2 py-1 rounded">GH₵ {track.price}</span>
              )}
            </div>

            <p className="text-sm text-[var(--muted-2)] mb-4">{track.description || ""}</p>

            <div className="space-y-3">
              {lessons.map((lessonData) => {
                return (
                  <div
                    key={lessonData.lessonTitle}
                    className="border-b border-[var(--line)] pb-4 last:border-0 last:pb-0"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-sm font-medium text-[var(--foreground)]">
                        {lessonData.lessonTitle}
                      </h4>
                      <span className="text-xs text-[var(--muted)]">
                        {lessonData.progressPercent}% complete
                      </span>
                    </div>
                    <p className="text-xs text-[var(--muted-2)]">
                      {lessonData.completedCount}/{lessonData.totalChapters} chapters
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
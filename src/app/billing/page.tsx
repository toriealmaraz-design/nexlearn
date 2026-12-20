"use client";

import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { useEffect, useState } from "react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { tracks, lessons, chapters, userPurchases } from "@/lib/schema";
import { and, eq } from "drizzle-orm";

export default function BillingPage() {
  const [purchases, setPurchases] = useState<Array<{
    itemId: string;
    itemType: string;
    pricePaid: number;
    purchasedAt: Date | null;
    verified: boolean | null;
  }>>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState("");

  useEffect(() => {
    async function fetchPurchases() {
      const session = await auth();
      const userIdFromSession = session?.user?.id;

      if (!userIdFromSession) {
        setUserId("");
        setPurchases([]);
        setLoading(false);
        return;
      }

      setUserId(userIdFromSession);

      const rows = await db
        .select({
          itemId: userPurchases.itemId,
          itemType: userPurchases.itemType,
          pricePaid: userPurchases.pricePaid,
          purchasedAt: userPurchases.purchasedAt,
          verified: userPurchases.verified,
        })
        .from(userPurchases)
        .where(eq(userPurchases.userId, userIdFromSession));

      setPurchases(rows);
      setLoading(false);
    }

    fetchPurchases();
  }, []);

  if (loading || !userId) {
    return (
      <div className="mx-auto max-w-2xl py-20">
        <p className="text-center text-[var(--muted)]">Loading your billing info…</p>
      </div>
    );
  }

  const totalSpent = purchases.reduce((sum, row) => sum + row.pricePaid, 0);
  const tracksPurchased = purchases.filter(
    (row) => row.itemType === "track"
  ).length;
  const lessonsPurchased = purchases.filter(
    (row) => row.itemType === "lesson"
  ).length;
  const chaptersPurchased = purchases.filter(
    (row) => row.itemType === "chapter"
  ).length;

  return (
    <div className="max-w-3xl mx-auto py-12">
      <Suspense fallback={<div className="text-center py-20">Loading…</div>}>
        {/* Header / Toolbar */}
        <header className="mb-8 border-b border-[var(--line)] pb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[var(--foreground)]">
                Billing &amp; Purchases
              </h1>
              <p className="text-[var(--muted)] text-sm">
                Manage your learning investments
              </p>
            </div>
            <div className="flex items-center gap-3">
              <p className="text-[var(--foreground)] font-medium">
                GH₵ {totalSpent}
              </p>
            </div>
          </div>
        </header>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {/* Tracks Purchased Card */}
          <div
            className="rounded-xl border border-[var(--line)] bg-[var(--glass)] p-4 hover:border-[rgba(93,240,168,.38)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <div className="flex items-start gap-3">
              <div className="bg-[var(--accent-ink)] rounded-lg p-2 flex-shrink-0">
                <span className="text-xs font-medium text-[var(--accent)]">T</span>
              </div>
              <div>
                <p className="text-[var(--muted)] text-sm uppercase tracking-wider">Tracks Purchased</p>
                <p className="text-[var(--foreground)] font-medium mt-1">{tracksPurchased}</p>
              </div>
            </div>
          </div>

          {/* Lessons Purchased Card */}
          <div
            className="rounded-xl border border-[var(--line)] bg-[var(--glass)] p-4 hover:border-[rgba(93,240,168,.38)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <div className="flex items-start gap-3">
              <div className="bg-[var(--accent-ink)] rounded-lg p-2 flex-shrink-0">
                <span className="text-xs font-medium text-[var(--accent)]">L</span>
              </div>
              <div>
                <p className="text-[var(--muted)] text-sm uppercase tracking-wider">Lessons Purchased</p>
                <p className="text-[var(--foreground)] font-medium mt-1">{lessonsPurchased}</p>
              </div>
            </div>
          </div>

          {/* Chapters Purchased Card */}
          <div
            className="rounded-xl border border-[var(--line)] bg-[var(--glass)] p-4 hover:border-[rgba(93,240,168,.38)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <div className="flex items-start gap-3">
              <div className="bg-[var(--accent-ink)] rounded-lg p-2 flex-shrink-0">
                <span className="text-xs font-medium text-[var(--accent)]">C</span>
              </div>
              <div>
                <p className="text-[var(--muted)] text-sm uppercase tracking-wider">Chapters Purchased</p>
                <p className="text-[var(--foreground)] font-medium mt-1">{chaptersPurchased}</p>
              </div>
            </div>
          </div>

          {/* Total Spent Card */}
          <div
            className="rounded-xl border border-[var(--line)] bg-[var(--glass)] p-4 hover:border-[rgba(93,240,168,.38)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <div className="flex items-start gap-3">
              <div className="bg-[var(--accent)] rounded-lg p-2 flex-shrink-0">
                <span className="text-xs font-semibold text-[var(--accent-ink)]">₵</span>
              </div>
              <div>
                <p className="text-[var(--muted)] text-sm uppercase tracking-wider">Total Spent</p>
                <p className="text-[var(--foreground)] font-medium mt-1">
                  GH₵ {totalSpent}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Purchase History Section */}
        {purchases.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-medium text-[var(--foreground)] mb-4">
              Purchase History
            </h2>
            <div className="space-y-3">
              {purchases.map((row) => {
                const type =
                  row.itemType === "track"
                    ? "Track"
                    : row.itemType === "lesson"
                    ? "Lesson"
                    : "Chapter";

                return (
                  <div
                    key={row.itemId}
                    className="border-b border-[var(--line)] py-3 last:border-0 last:py-0"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-[var(--muted)]">{type}</span>
                      <span className="text-[var(--accent)] font-medium">
                        GH₵ {row.pricePaid}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--muted-2)]">
                      Purchased {row.purchasedAt ? new Date(row.purchasedAt).toLocaleDateString() : "Unknown date"} •
                      {row.verified ? (
                        <span className="text-[var(--accent)]">
                          Verified
                        </span>
                      ) : (
                        <span className="text-[var(--muted-2)]">
                          Pending
                        </span>
                      )}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* No purchases state */}
        {purchases.length === 0 && (
          <div className="text-center py-12">
            <p className="text-[var(--muted)] text-lg">
              No purchases yet
            </p>
            <p className="mt-4 text-[var(--muted-2)]">
              Start learning by enrolling in tracks or purchasing individual lessons.
            </p>
            <div className="mt-6">
              <Link
                href="/tracks"
                className="rounded-xl border border-[var(--line)] bg-[var(--glass)] px-5 py-3 text-sm font-medium text-[var(--accent-ink)] transition hover:bg-[var(--accent-2)]">
                Browse Free Tracks
              </Link>
              <Link
                href="/login?callbackUrl=/billing"
                className="rounded-xl border border-[var(--accent)] bg-[var(--accent)] px-5 py-3 text-sm font-medium text-[var(--accent-ink)] transition hover:bg-[var(--accent-2)]">
                Purchase Paid Lesson
              </Link>
            </div>
          </div>
        )}

        {/* CTAs */}
        {purchases.length === 0 ? (
          <div className="mt-8">
            <p className="text-sm text-[var(--muted-2)] mb-4">
              Start your learning journey:
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/tracks"
                className="rounded-xl border border-[var(--line)] bg-[var(--glass)] px-4 py-3 text-sm font-medium text-[var(--accent-ink)] transition hover:bg-[var(--accent-2)]">
                Browse Free Tracks
              </Link>
              <Link
                href="/login?callbackUrl=/billing"
                className="rounded-xl border border-[var(--accent)] bg-[var(--accent)] px-4 py-3 text-sm font-medium text-[var(--accent-ink)] transition hover:bg-[var(--accent-2)]">
                Purchase Paid Lesson
              </Link>
            </div>
          </div>
        ) : null}
      </Suspense>
    </div>
  );
}
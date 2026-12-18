"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { FAQS } from "@/lib/faq";

export default function FaqPage() {
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const visibleFaqs = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return FAQS;
    return FAQS.filter((faq) =>
      `${faq.question} ${faq.answer} ${faq.keywords}`.toLowerCase().includes(term),
    );
  }, [query]);

  async function copyLink(id: string) {
    const url = `${location.origin}${location.pathname}#${id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      window.clearTimeout(toastTimer.current);
      toastTimer.current = window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopiedId(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:py-16">
      <header className="mx-auto max-w-3xl text-center">
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-[var(--accent)]">FAQ</p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-5xl">Questions You&apos;re Probably Thinking</h1>
        <p className="mt-5 text-base leading-7 text-[var(--muted)]">
          We get it. This sounds too good to be true. It&apos;s not. Here&apos;s the deal.
        </p>
      </header>

      <div className="mx-auto mt-10 flex max-w-2xl flex-col items-center gap-3 sm:flex-row">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search questions, e.g. free, tools, stuck"
          aria-label="Search frequently asked questions"
          className="w-full rounded-full border border-[var(--line-strong)] bg-white/5 px-5 py-3 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted-2)] focus:border-[var(--accent)]"
        />
        <span className="shrink-0 text-xs tabular-nums text-[var(--muted-2)]">
          {visibleFaqs.length} {visibleFaqs.length === 1 ? "question" : "questions"}
        </span>
      </div>

      <div className="mx-auto mt-8 flex max-w-3xl flex-col gap-3">
        {visibleFaqs.map((faq) => (
          <details
            key={faq.id}
            id={faq.id}
            open={openId === faq.id}
            className="scroll-mt-24 rounded-2xl border border-[var(--line)] bg-[var(--glass)] p-0 backdrop-blur-md"
          >
            <summary
              className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-base font-semibold"
              onClick={(event) => {
                event.preventDefault();
                setOpenId((current) => (current === faq.id ? null : faq.id));
              }}
            >
              <span>{faq.question}</span>
              <button
                type="button"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  void copyLink(faq.id);
                }}
                aria-label={`Copy link to ${faq.question}`}
                className="shrink-0 rounded-lg border border-[var(--line)] px-2 py-1 text-xs text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                {copiedId === faq.id ? "Copied" : "↗"}
              </button>
            </summary>
            <p className="border-t border-[var(--line)] px-5 py-5 text-sm leading-7 text-[var(--muted)]">
              {faq.answer}
              {faq.link ? <Link href={faq.link.href} className="text-[var(--accent)] underline underline-offset-4">{faq.link.text}</Link> : null}
              {faq.link ? "." : null}
            </p>
          </details>
        ))}
        {visibleFaqs.length === 0 && (
          <p className="py-12 text-center text-sm text-[var(--muted)]">No questions match that search.</p>
        )}
      </div>

      <div className="mt-12 text-center text-sm text-[var(--muted)]">
        Still stuck? <Link href="/tracks" className="text-[var(--accent)] underline underline-offset-4">Browse the free tracks</Link>.
      </div>
    </div>
  );
}

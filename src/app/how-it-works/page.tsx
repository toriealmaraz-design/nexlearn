import type { Metadata } from "next";
import Link from "next/link";
import { CURRICULUM_PHASES } from "@/lib/curriculum-phases";

export const metadata: Metadata = {
  title: "How it works — TheLazyDeveloper on NexLearn",
  description: "Five phases, 21 modules and 109 lessons from first prompt to a shipped app.",
};

const phaseCounts = [
  "3 modules · 26 lessons",
  "4 modules · 27 lessons",
  "4 modules · 17 lessons",
  "4 modules · 19 lessons",
  "6 modules · 20 lessons",
];

const steps = [
  {
    title: "Pick a phase",
    body: "Start where you are. The five phases run from setup and prompts through debugging, deployment, performance and growth.",
  },
  {
    title: "Work one module",
    body: "Each module gives you the concept, the prompts and a small build task. No locked sequence and no paywall.",
  },
  {
    title: "Build it yourself",
    body: "Use Cursor, Claude Code, Codex or whichever tool you like. The principles work across all of them.",
  },
  {
    title: "Ship and self-audit",
    body: "You finish with a production app and a repeatable checklist for keys, authorization, hosting bills and accessibility.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
      <header className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-[var(--accent)]">How it works</p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-5xl">From first prompt to a live URL.</h1>
        <p className="mt-5 text-base leading-7 text-[var(--muted)]">
          21 modules. 109 lessons. Around 23 hours. Every word free, and in an order that actually builds on itself.
        </p>
        <div className="mt-7 flex flex-wrap gap-3 text-sm">
          <Link href="/tracks" className="rounded-full bg-[var(--accent)] px-5 py-3 font-semibold text-[var(--accent-ink)] transition hover:bg-[var(--accent-2)]">Start learning</Link>
          <Link href="/faq" className="rounded-full border border-[var(--line-strong)] px-5 py-3 font-medium text-[var(--foreground)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]">Read the FAQ</Link>
        </div>
      </header>

      <section className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Learning steps">
        {steps.map((step, index) => (
          <article key={step.title} className="rounded-2xl border border-[var(--line)] bg-[var(--glass)] p-5">
            <span className="text-xs font-semibold tabular-nums text-[var(--accent)]">0{index + 1}</span>
            <h2 className="mt-3 text-lg font-semibold">{step.title}</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{step.body}</p>
          </article>
        ))}
      </section>

      <section className="mt-14" aria-labelledby="phases-heading">
        <h2 id="phases-heading" className="text-2xl font-semibold tracking-tight">The five phases</h2>
        <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {CURRICULUM_PHASES.map((phase, index) => (
            <li key={phase.id} className="rounded-xl border border-[var(--line)] bg-[var(--glass)] p-4">
              <span className="text-xs font-medium tabular-nums text-[var(--accent)]">0{index + 1}</span>
              <h3 className="mt-3 text-sm font-semibold">{phase.label}</h3>
              <p className="mt-2 text-xs leading-5 text-[var(--muted)]">{phase.description}</p>
              <p className="mt-3 text-xs tabular-nums text-[var(--muted-2)]">{phaseCounts[index]}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

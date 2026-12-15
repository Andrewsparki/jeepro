"use client";

import { memo } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Timer } from "lucide-react";

interface DashboardHeroProps {
  lastActiveChapter: {
    subjectSlug: string;
    subjectName: string;
    chapterSlug: string;
    chapterTitle: string;
  } | null;
  completion?: number;
}

export const DashboardHero = memo(function DashboardHero({ lastActiveChapter, completion }: DashboardHeroProps) {
  const href = lastActiveChapter
    ? `/dashboard/study/${lastActiveChapter.subjectSlug}/${lastActiveChapter.chapterSlug}`
    : "/dashboard/study";

  return (
    <section aria-labelledby="dashboard-resume" className="relative isolate app-panel app-panel-padding overflow-hidden border-accent/25">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgba(var(--accent-rgb),0.26),transparent_72%)]" />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-medium text-accent">
          <BookOpen aria-hidden className="size-4" /> {lastActiveChapter ? "Continue learning" : "Study workspace"}
        </p>
        {lastActiveChapter && <span className="text-xs text-muted-foreground">{lastActiveChapter.subjectName}</span>}
      </div>
      <h2 id="dashboard-resume" className="max-w-xl break-words app-page-title">
        {lastActiveChapter?.chapterTitle ?? "Pick a subject to get started"}
      </h2>
      {completion !== undefined && (
        <div className="mt-4 flex max-w-sm items-center gap-3">
          <progress aria-label="Chapter mastery" max={100} value={completion} className="dashboard-mastery h-1.5 w-full appearance-none overflow-hidden rounded-full" />
          <span className="text-xs font-medium tabular-nums text-muted-foreground">{completion}% mastered</span>
        </div>
      )}
      <div className="mt-6 flex flex-wrap gap-2">
        <Link href={href} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-foreground hover:bg-accent-hover">
          {lastActiveChapter ? "Resume chapter" : "Browse subjects"} <ArrowRight aria-hidden className="size-4" />
        </Link>
        <Link href="/dashboard/focus" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-background/30 px-4 text-sm font-medium hover:border-accent/50">
          <Timer aria-hidden className="size-4" /> Open Focus
        </Link>
      </div>
    </section>
  );
});

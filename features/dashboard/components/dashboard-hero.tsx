"use client";

import { memo } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStudySession } from "@/features/study/context/study-session-context";

interface DashboardHeroProps {
  userName: string;
  lastActiveChapter: {
    subjectSlug: string;
    subjectName: string;
    chapterSlug: string;
    chapterTitle: string;
  } | null;
}

export const DashboardHero = memo(function DashboardHero({ userName, lastActiveChapter }: DashboardHeroProps) {
  const { startSession } = useStudySession();

  return (
    <header className="relative isolate flex flex-wrap items-center justify-between gap-x-10 gap-y-5 overflow-hidden px-5 py-8 sm:px-8 sm:py-10">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgba(var(--accent-rgb),0.23),transparent_70%)]" />
      <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-2">
        <span className="text-xs font-medium text-accent">Study dashboard</span>
        <h1 className="break-words text-3xl font-bold tracking-tight text-foreground sm:text-5xl">Welcome, {userName}.</h1>
        {lastActiveChapter ? (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <BookOpen className="size-4 shrink-0 text-accent" aria-hidden />
            <span>{lastActiveChapter.subjectName}</span>
            <span aria-hidden> / </span>
            <span className="font-medium text-foreground">{lastActiveChapter.chapterTitle}</span>
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">Start a study session or pick a subject to explore.</p>
        )}
      </div>

      {lastActiveChapter ? (
        <Button asChild className="min-h-11 gap-2 rounded-xl bg-accent px-4 text-accent-foreground hover:bg-accent-hover">
          <Link href={`/dashboard/study/${lastActiveChapter.subjectSlug}/${lastActiveChapter.chapterSlug}`}>
            Resume chapter <ArrowRight className="size-4" aria-hidden />
          </Link>
        </Button>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => startSession()} className="min-h-11 gap-2 rounded-xl bg-accent px-4 text-accent-foreground hover:bg-accent-hover">
            <Play className="size-4" aria-hidden /> Start studying
          </Button>
          <Button asChild variant="ghost" className="min-h-11 rounded-xl px-4">
            <Link href="/dashboard/study">Browse subjects</Link>
          </Button>
        </div>
      )}
    </header>
  );
});

"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Atom, BookOpen, CalendarDays, Clock, Flame, FlaskConical, FunctionSquare, SlidersHorizontal, Target, Trophy } from "lucide-react";
import { DashboardShell } from "./dashboard-shell";
import { DashboardHero } from "./dashboard-hero";
import { TodaysTimeline } from "./todays-timeline";
import { StudyCoach } from "./study-coach";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/components/auth-provider";
import { LevelUpToast } from "@/features/gamification/components/level-up-toast";
import { MilestoneCelebration } from "@/features/gamification/components/milestone-celebration";
import { DailyMissionsCard } from "@/features/daily-missions/components/daily-missions-card";
import { useDashboardData, type CompleteDashboardMetrics } from "@/features/dashboard/context/dashboard-data-context";
import { getSessionActivityLabel } from "@/features/study-engine/models/session-label";
import { usePerformance } from "@/lib/performance-context";

const WeeklyProgress = dynamic(() => import("./weekly-progress").then((module) => module.WeeklyProgress), {
  loading: () => <Skeleton className="h-52 w-full rounded-xl" />,
});
const JourneyTracker = dynamic(() => import("./journey-tracker").then((module) => module.JourneyTracker), {
  loading: () => <Skeleton className="h-48 w-full rounded-xl" />,
});

const panel = "min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-6";
const columns = "grid min-w-0 items-start gap-5 @min-[58rem]:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]";
const subjectIcons = {
  physics: Atom,
  chemistry: FlaskConical,
  mathematics: FunctionSquare,
} as const;

const shortcuts = [
  { title: "JEE practice", href: "/dashboard/tests", icon: Target },
  { title: "Boards practice", href: "/dashboard/boards", icon: BookOpen },
  { title: "Analytics", href: "/dashboard/analytics", icon: Clock },
];

export function DashboardContent({ initialMetrics }: { initialMetrics?: CompleteDashboardMetrics | null }) {
  const dashboard = useDashboardData();
  const { profile, user } = useAuth();
  const { animatedStats, isReducedMotion } = usePerformance();
  const critical = dashboard.criticalMetrics ?? initialMetrics;
  const secondary = dashboard.secondaryMetrics ?? initialMetrics;

  if (!critical) {
    return <DashboardShell className="px-0 sm:px-2">
      {dashboard.loadError ? (
        <div className={panel}>
          <p role="alert">Couldn’t load your dashboard.</p>
          <button type="button" className="mt-3 rounded-lg border border-border px-4 py-2" onClick={() => void dashboard.refreshMetrics()}>Try again</button>
        </div>
      ) : (
        <div aria-busy="true" aria-label="Loading dashboard" className="@container mx-auto max-w-7xl space-y-5">
          <Skeleton className="h-48 w-full rounded-2xl" />
          <div className={columns}>
            <Skeleton className="h-64 rounded-2xl" />
            <Skeleton className="h-56 rounded-2xl" />
          </div>
        </div>
      )}
    </DashboardShell>;
  }

  const firstName = (profile?.full_name?.trim() || user?.email?.split("@")[0] || "Student").split(/\s+/)[0];
  const activeChapter = critical.lastActiveChapter;
  const activeSubject = critical.syllabus.find(({ slug }) => slug === activeChapter?.subjectSlug);
  const completion = activeSubject?.chapters.find(({ slug }) => slug === activeChapter?.chapterSlug)?.completionPercentage;
  const recent = critical.study_sessions.slice(0, 4);
  const stats = [
    { title: "Study time today", value: critical.todayStudyTimeFormatted, icon: Clock },
    { title: "Topics mastered", value: critical.masteredTopics, icon: Target },
    { title: "Current streak", value: critical.currentStreak + (critical.currentStreak === 1 ? " day" : " days"), icon: Flame },
    { title: "Level", value: secondary?.xpDetails.currentLevel ?? "—", icon: Trophy },
  ];

  return (
    <DashboardShell className="px-0 sm:px-2">
      {secondary && <>
        <LevelUpToast currentLevel={secondary.xpDetails.currentLevel} />
        <MilestoneCelebration streakDays={critical.currentStreak} />
      </>}
      <div className="@container mx-auto max-w-7xl space-y-5 pb-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="break-words text-2xl font-bold tracking-tight sm:text-3xl">Welcome, {firstName}.</h1>
          <Link href="/dashboard/settings?tab=performance#settings-panel" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-sm text-muted-foreground hover:border-accent/50 hover:text-foreground">
            <SlidersHorizontal aria-hidden className="size-4" /> Motion settings
          </Link>
        </header>

        <div className={columns}>
          <div className="min-w-0 space-y-5">
            <DashboardHero lastActiveChapter={activeChapter} completion={completion} />

            <dl className="grid grid-cols-2 gap-2 @min-[42rem]:grid-cols-4">
              {stats.map(({ title, value, icon: Icon }) => (
                <div key={title} className="min-w-0 rounded-xl border border-border bg-surface px-3 py-3">
                  <dt className="flex items-start gap-2 text-xs text-muted-foreground">
                    <Icon aria-hidden className="size-4 shrink-0 text-accent" />
                    {title}
                  </dt>
                  <dd className="mt-2 whitespace-normal text-xl font-semibold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>

            <nav aria-label="Study shortcuts" className="flex flex-wrap gap-2">
              {shortcuts.map(({ title, href, icon: Icon }) => (
                <Link key={href} href={href} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-sm font-medium hover:border-accent/50 hover:bg-accent/5">
                  <Icon aria-hidden className="size-4 text-accent" /> {title}
                  <ArrowUpRight aria-hidden className="size-3.5 text-muted-foreground" />
                </Link>
              ))}
            </nav>

            <section aria-labelledby="subjects-heading" className={panel}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 id="subjects-heading" className="text-lg font-semibold sm:text-xl">Subject progress</h2>
                <Link href="/dashboard/study" className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline">All subjects <ArrowRight aria-hidden className="size-4" /></Link>
              </div>
              {critical.syllabus.map((subject) => {
                const topics = subject.chapters.flatMap((chapter) => chapter.topics);
                const mastered = topics.filter((topic) => topic.status === "Mastered").length;
                const percent = topics.length ? Math.round(mastered / topics.length * 100) : 0;
                const Icon = subjectIcons[subject.slug as keyof typeof subjectIcons] ?? BookOpen;
                return (
                  <Link key={subject.id} href={"/dashboard/syllabus?subject=" + encodeURIComponent(subject.slug)} className="group -mx-1 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-2 py-3 hover:bg-accent/5 focus-visible:outline-2 focus-visible:outline-accent">
                    <span className="grid size-9 place-items-center rounded-xl border border-border bg-secondary text-accent"><Icon aria-hidden className="size-4" /></span>
                    <div className="min-w-0">
                      <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3">
                        <span className="text-sm font-semibold group-hover:text-accent">{subject.name}</span>
                        <span className="text-xs tabular-nums text-muted-foreground">{mastered}/{topics.length} topics</span>
                      </div>
                      <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-muted"><span style={{ width: percent + "%" }} className="block h-full rounded-full bg-accent" /></span>
                    </div>
                    <span className="min-w-9 text-right text-sm font-medium tabular-nums">{percent}%</span>
                  </Link>
                );
              })}
              {critical.syllabus.length === 0 && <p className="text-sm text-muted-foreground">Subject progress is temporarily unavailable.</p>}
            </section>

            <section aria-label="Weekly progress" className={panel} data-context-target="dashboard-widget" data-context-id="weekly-progress">
              <WeeklyProgress hoursCompleted={critical.weeklyStudyHours} sessions={critical.study_sessions} animate={animatedStats && !isReducedMotion} />
            </section>

            <section aria-labelledby="recent-heading" className={panel}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 id="recent-heading" className="text-lg font-semibold sm:text-xl">Recent sessions</h2>
                <Link href="/dashboard/history" className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline">Study history <ArrowRight aria-hidden className="size-4" /></Link>
              </div>
              {recent.length ? (
                <ul className="divide-y divide-border">
                  {recent.map((session) => {
                    const label = getSessionActivityLabel(session);
                    const subject = critical.syllabus.find(({ id }) => id === session.subject_id);
                    const chapter = subject?.chapters.find(({ id }) => id === session.chapter_id);
                    const seconds = session.duration_seconds;
                    return <li key={session.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div className="min-w-0">
                        <span className="block break-words font-medium">{chapter?.title ?? label}</span>
                        {chapter && <span className="text-xs text-muted-foreground">{label}</span>}
                      </div>
                      <span className="shrink-0 tabular-nums text-muted-foreground">{Math.floor(seconds / 60)}m {seconds % 60}s</span>
                    </li>;
                  })}
                </ul>
              ) : <p className="text-sm text-muted-foreground">Your saved study sessions will appear here.</p>}
            </section>
          </div>

          <div className="min-w-0 space-y-5">
            <section aria-labelledby="today-heading" className={panel} data-context-target="dashboard-widget" data-context-id="timeline">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 id="today-heading" className="inline-flex items-center gap-2 text-lg font-semibold sm:text-xl"><CalendarDays aria-hidden className="size-4 text-accent" /> Today’s plan</h2>
                <Link href="/dashboard/planner" className="text-sm font-medium text-accent hover:underline">Planner</Link>
              </div>
              {secondary ? <TodaysTimeline events={secondary.todaysEvents} /> : dashboard.loadError
                ? <button type="button" className="text-sm text-accent underline" onClick={() => void dashboard.refreshMetrics()}>Retry loading your plan</button>
                : <Skeleton className="mt-4 h-24 rounded-xl" />}
            </section>
            <DailyMissionsCard missions={secondary?.dailyMissions} isLoading={!secondary && !dashboard.loadError} />
            {user && <StudyCoach key={user.id} userId={user.id} critical={critical} secondary={secondary ?? null} />}
            {secondary && <section aria-labelledby="milestones-heading" className={panel}>
              <h2 id="milestones-heading" className="mb-4 text-lg font-semibold sm:text-xl">Milestones</h2>
              <JourneyTracker xpDetails={secondary.xpDetails} achievements={secondary.achievements} />
            </section>}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

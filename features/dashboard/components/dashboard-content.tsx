"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Atom, BookOpen, CalendarDays, Clock, Flame, FlaskConical, FunctionSquare, Target, Timer, Trophy } from "lucide-react";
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
  { title: "Focus timer", href: "/dashboard/focus", icon: Timer },
  { title: "JEE practice", href: "/dashboard/tests", icon: Target },
  { title: "Boards practice", href: "/dashboard/boards", icon: BookOpen },
  { title: "Study history", href: "/dashboard/history", icon: Clock },
];

export function DashboardContent({ initialMetrics }: { initialMetrics?: CompleteDashboardMetrics | null }) {
  const dashboard = useDashboardData();
  const { profile, user } = useAuth();
  const { pageTransitions } = usePerformance();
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
        <div className="overflow-hidden rounded-2xl border border-border bg-secondary">
          <DashboardHero userName={firstName} lastActiveChapter={critical.lastActiveChapter} />
          <dl className="grid grid-cols-2 divide-border border-t border-border bg-surface @min-[40rem]:grid-cols-4">
            {stats.map(({ title, value, icon: Icon }, index) => (
              <div key={title} className={[
                "grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-1 px-3 py-4 sm:px-5",
                index % 2 === 1 ? "border-l border-border" : "",
                index === 2 ? "@min-[40rem]:border-l @min-[40rem]:border-border" : "",
                index >= 2 ? "border-t border-border @min-[40rem]:border-t-0" : "",
              ].join(" ")}>
                <Icon aria-hidden className="size-4 text-accent" />
                <dt className="text-xs text-muted-foreground">{title}</dt>
                <dd className="col-start-2 text-xl font-semibold tabular-nums sm:text-2xl">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <nav aria-label="Study shortcuts" className="grid grid-cols-2 gap-2 @min-[40rem]:grid-cols-4">
          {shortcuts.map(({ title, href, icon: Icon }) => (
            <Link key={href} href={href} className="group flex min-h-12 items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm font-medium hover:border-accent/50 hover:bg-accent/5 focus-visible:outline-2 focus-visible:outline-accent sm:px-4">
              <Icon aria-hidden className="size-4 shrink-0 text-accent" />
              <span className="grow">{title}</span>
              <ArrowUpRight aria-hidden className="hidden size-4 shrink-0 text-muted-foreground group-hover:text-accent sm:block" />
            </Link>
          ))}
        </nav>

        <div className={columns}>
          <div className="min-w-0 space-y-5">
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
              <WeeklyProgress hoursCompleted={critical.weeklyStudyHours} sessions={critical.study_sessions} animate={pageTransitions} />
            </section>

            {secondary && <section aria-labelledby="milestones-heading" className={panel}>
              <h2 id="milestones-heading" className="mb-4 text-lg font-semibold sm:text-xl">Milestones</h2>
              <JourneyTracker xpDetails={secondary.xpDetails} achievements={secondary.achievements} />
            </section>}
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
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

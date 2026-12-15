import Link from "next/link";
import { ArrowUpRight, Check, Flag, Trophy } from "lucide-react";
import type { Achievement, XPDetails } from "@/features/gamification/services/gamification";

interface JourneyTrackerProps {
  xpDetails: XPDetails;
  achievements: Achievement[];
}

function Progress({ label, value }: { label: string; value: number }) {
  return <progress
    aria-label={label}
    max={100}
    value={Math.min(100, Math.max(0, value))}
    className="dashboard-mastery block h-1.5 w-full appearance-none overflow-hidden rounded-full"
  />;
}

export function JourneyTracker({ xpDetails, achievements }: JourneyTrackerProps) {
  const unlocked = achievements.filter(({ unlocked }) => unlocked);
  const next = achievements.filter(({ unlocked }) => !unlocked)
    .sort((a, b) => (b.progress_percentage ?? 0) - (a.progress_percentage ?? 0))[0];
  const remainingXP = Math.max(0, xpDetails.nextLevelXP - xpDetails.totalXP);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-accent/20 bg-accent/5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="inline-flex items-center gap-2 text-xl font-semibold tracking-tight">
            <Trophy aria-hidden className="size-4 text-accent" /> Level {xpDetails.currentLevel}
          </p>
          <p className="app-caption tabular-nums">{xpDetails.totalXP.toLocaleString("en-IN")} XP total</p>
        </div>
        <div className="mt-3 space-y-2">
          <Progress label={`Progress toward level ${xpDetails.currentLevel + 1}`} value={xpDetails.progressPercentage} />
          <p className="app-caption tabular-nums">{remainingXP.toLocaleString("en-IN")} XP to level {xpDetails.currentLevel + 1}</p>
        </div>
      </div>

      {next && (
        <div className="space-y-2.5">
          <p className="app-caption inline-flex items-center gap-1.5"><Flag aria-hidden className="size-3.5 text-accent" /> Next achievement</p>
          <div>
            <h3 className="text-sm font-semibold">{next.title}</h3>
            <p className="app-copy mt-0.5">{next.description}</p>
          </div>
          {next.requirement_value != null && next.requirement_value > 0 && (
            <div className="flex items-center gap-3">
              <Progress label={`${next.title} progress`} value={next.progress_percentage ?? 0} />
              <span className="app-caption shrink-0 tabular-nums">{next.current_progress ?? 0}/{next.requirement_value}</span>
            </div>
          )}
        </div>
      )}

      <div className="border-t border-border pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="app-caption">{unlocked.length} of {achievements.length} unlocked</p>
          <Link href="/dashboard/achievements" className="inline-flex min-h-9 items-center gap-1 text-sm font-medium text-accent hover:underline">
            All achievements <ArrowUpRight aria-hidden className="size-3.5" />
          </Link>
        </div>
        {unlocked.length > 0 && (
          <ul className="mt-1 space-y-2">
            {unlocked.slice(0, 2).map(({ id, title }) => (
              <li key={id} className="flex items-center gap-2 text-sm">
                <Check aria-hidden className="size-3.5 shrink-0 text-success" /> {title}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

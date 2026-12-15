"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { useCookieConsent } from "@/features/privacy/context/cookie-consent-context";
import { getStoredConsent } from "@/features/privacy/services/cookie-consent.service";
import type { CriticalDashboardMetrics, SecondaryDashboardMetrics } from "@/features/dashboard/context/dashboard-data-context";

type Props = {
  critical: CriticalDashboardMetrics;
  secondary: SecondaryDashboardMetrics | null;
  userId: string;
};

type Step = { title: string; reason: string; href: string; action: string };
const starter: Step = {
  title: "Try a short practice set",
  reason: "A short PCM drill is a quick way to get started.",
  href: "/dashboard/tests",
  action: "Open JEE Practice",
};

function subscribe(callback: () => void) {
  window.addEventListener("jee-cookie-consent-change", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("jee-cookie-consent-change", callback);
    window.removeEventListener("storage", callback);
  };
}

function preferencesEnabled() {
  return getStoredConsent()?.preferences === true;
}

function recommend({ critical, secondary, userId }: Props): Step[] {
  // The dashboard context can briefly retain metrics while the account changes.
  if (critical.progress.some((row) => row.user_id !== userId)
      || critical.study_sessions.some((row) => row.user_id !== userId)) return [starter];

  const chapters = critical.syllabus.flatMap((subject) => subject.chapters.map((chapter) => ({
    chapter,
    href: "/dashboard/study/" + encodeURIComponent(subject.slug) + "/" + encodeURIComponent(chapter.slug),
  })));
  const steps: Step[] = [];
  const pending = (secondary?.todaysEvents ?? [])
    .filter((event) => event.status === "pending" && event.user_id === userId)
    .sort((a, b) => a.start_time.localeCompare(b.start_time))[0];
  if (pending) {
    steps.push({ title: pending.title, reason: "This is the next unfinished item on today’s planner.", href: pending.id ? "/dashboard/planner#planner-event-" + encodeURIComponent(pending.id) : "/dashboard/planner", action: "Open planner" });
  }

  const revision = chapters.find(({ chapter }) => chapter.topics.some((topic) => topic.status === "Needs Revision"));
  if (revision) {
    steps.push({
      title: "Review " + revision.chapter.title,
      reason: "At least one topic in this chapter is marked Needs Revision.",
      href: revision.href,
      action: "Open chapter",
    });
  }

  const last = critical.lastActiveChapter;
  const resume = last && chapters.find(({ href, chapter }) =>
    href === "/dashboard/study/" + encodeURIComponent(last.subjectSlug) + "/" + encodeURIComponent(last.chapterSlug)
    && chapter.completionPercentage < 100);
  const current = resume || chapters.find(({ chapter }) => chapter.status === "In Progress");
  if (current && !steps.some(({ href }) => href === current.href)) {
    steps.push({
      title: "Continue " + current.chapter.title,
      reason: resume ? "This is the last chapter you studied and it still has topics to finish." : "You’ve started this chapter and still have topics to finish.",
      href: current.href,
      action: "Continue studying",
    });
  }

  return [...steps, starter].slice(0, 3);
}

export function StudyCoach(props: Props) {
  const { openPreferencesModal } = useCookieConsent();
  const enabled = useSyncExternalStore(subscribe, preferencesEnabled, () => false);
  const [first, ...others] = enabled ? recommend(props) : [starter];

  return (
    <section aria-labelledby="study-coach-heading" className="space-y-4 rounded-2xl border border-glass-border bg-surface p-5 sm:p-6">
      <h2 id="study-coach-heading" className="text-lg font-semibold">{enabled ? "Your next study step" : "Study suggestions"}</h2>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h3 className="break-words font-semibold">{first.title}</h3>
          <p className="text-sm text-muted-foreground">{first.reason}</p>
        </div>
        <Link href={first.href} className="rounded-lg border border-accent px-4 py-2 text-sm font-semibold text-accent hover:bg-accent/10">
          {first.action}
        </Link>
      </div>
      {others.length > 0 && <details>
        <summary className="cursor-pointer text-sm font-medium">Other options</summary>
        <ul className="mt-3 space-y-3">
          {others.map((step) => <li key={step.href}>
            <Link href={step.href} className="text-sm text-accent underline">{step.title}</Link>
            <p className="text-sm text-muted-foreground">{step.reason}</p>
          </li>)}
        </ul>
      </details>}
      <p className="text-xs text-muted-foreground">
        {enabled ? "Suggestions use your JeePro study activity and planner." : "Enable Preferences for suggestions based on your study activity."}{" "}
        <button type="button" className="min-h-8 text-accent underline" onClick={openPreferencesModal}>Manage preferences</button>
      </p>
    </section>
  );
}

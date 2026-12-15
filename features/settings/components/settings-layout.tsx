"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowDownRight, BookOpen, Info, Palette, Search, ShieldCheck,
  SlidersHorizontal, User, Volume2, Zap, type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { dispatchInteractionSound } from "@/lib/sound-engine";
import { ProfileSection } from "./sections/profile-section";
import { AppearanceSection } from "./sections/appearance-section";
import { StudyExperienceSection } from "./sections/study-experience-section";
import { SoundNotificationSection } from "./sections/sound-notification-section";
import { PrivacySection } from "./sections/privacy-section";
import { AboutSection } from "./sections/about-section";
import { PerformanceSection } from "./sections/performance-section";

type Category = {
  id: string;
  label: string;
  description: string;
  keywords: string;
  icon: LucideIcon;
  tone: string;
  Section: React.ComponentType;
};

const categories: Category[] = [
  { id: "account", label: "Account", description: "Profile and exam target", keywords: "name email avatar birthday sign out password", icon: User, tone: "text-sky-300 bg-sky-400/10", Section: ProfileSection },
  { id: "appearance", label: "Appearance", description: "Themes and display", keywords: "theme dark light layout viewport", icon: Palette, tone: "text-violet-300 bg-violet-400/10", Section: AppearanceSection },
  { id: "performance", label: "Performance & Motion", description: "Navigation, opening and effects", keywords: "animations reduced motion presets graphics battery slow", icon: Zap, tone: "text-amber-300 bg-amber-400/10", Section: PerformanceSection },
  { id: "study", label: "Study & Focus", description: "Focus preferences", keywords: "timer pomodoro sync breaks", icon: BookOpen, tone: "text-emerald-300 bg-emerald-400/10", Section: StudyExperienceSection },
  { id: "notifications", label: "Sound & Alerts", description: "Volume and notifications", keywords: "mute audio sounds toast", icon: Volume2, tone: "text-pink-300 bg-pink-400/10", Section: SoundNotificationSection },
  { id: "privacy", label: "Privacy & Data", description: "Cookies, export and reset", keywords: "analytics personalization consent backup delete progress", icon: ShieldCheck, tone: "text-teal-300 bg-teal-400/10", Section: PrivacySection },
  { id: "about", label: "About & Support", description: "Platform info and help", keywords: "version support updates creator", icon: Info, tone: "text-indigo-300 bg-indigo-400/10", Section: AboutSection },
];

export function SettingsLayout() {
  const params = useSearchParams();
  const selected = params.get("tab");
  const current = categories.find(({ id }) => id === selected) ?? categories[0];
  const { Section, icon: Icon } = current;
  const [query, setQuery] = useState("");
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const matches = categories.filter(({ label, description, keywords }) =>
    terms.every((term) => (label + " " + description + " " + keywords).toLowerCase().includes(term)));

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 pb-16">
      <header className="relative isolate overflow-hidden rounded-3xl border border-border bg-surface px-5 py-7 sm:px-9 sm:py-10">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-32 -z-10 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 right-16 -z-10 h-48 w-48 rounded-full bg-violet-500/15 blur-3xl" />
        <div className="mb-5 inline-grid size-11 place-items-center rounded-2xl border border-accent/25 bg-accent/10 text-accent">
          <SlidersHorizontal aria-hidden className="size-5" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Settings</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground sm:text-base">Make JeePro work the way you study.</p>
        <label className="mt-6 flex max-w-md items-center gap-3 rounded-xl border border-border bg-background/80 px-4 focus-within:border-accent">
          <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <span className="sr-only">Find a setting</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find a setting, e.g. volume"
            className="min-h-12 w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </label>
      </header>

      <nav aria-label="Settings categories" className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 xl:grid-cols-4">
        {matches.map(({ id, label, description, icon: CategoryIcon, tone }) => {
          const active = current.id === id;
          return <Link
            key={id}
            href={"/dashboard/settings?tab=" + id + "#settings-panel"}
            aria-current={active ? "page" : undefined}
            onClick={() => { dispatchInteractionSound("ui.tab"); setQuery(""); }}
            className={cn(
              "group relative min-w-0 rounded-2xl border p-3 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent sm:p-4",
              active ? "border-accent/60 bg-accent/10" : "border-border bg-surface hover:border-accent/40 hover:bg-surface-hover",
            )}
          >
            <span className={cn("mb-3 inline-grid size-9 place-items-center rounded-xl", tone)}><CategoryIcon aria-hidden className="size-4" /></span>
            <ArrowDownRight aria-hidden className={cn("absolute right-3 top-3 size-4", active ? "text-accent" : "text-muted-foreground")} />
            <span className="block text-sm font-semibold">{label}</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">{description}</span>
          </Link>;
        })}
      </nav>
      {matches.length === 0 && <p role="status" className="rounded-xl border border-border bg-surface p-4 text-sm text-muted-foreground">No settings matched. Try “theme”, “cookies”, or “volume”.</p>}

      <section id="settings-panel" aria-labelledby="settings-section-title" className="min-w-0 scroll-mt-6 space-y-5">
        <header className="flex items-center gap-3 border-b border-border pb-4">
          <span className={cn("inline-grid size-10 shrink-0 place-items-center rounded-xl", current.tone)}><Icon aria-hidden className="size-5" /></span>
          <div>
            <h2 id="settings-section-title" className="text-2xl font-bold tracking-tight">{current.label}</h2>
            <p className="text-sm text-muted-foreground">{current.description}</p>
          </div>
        </header>
        <div key={current.id} className="page-transition"><Section /></div>
      </section>
    </div>
  );
}

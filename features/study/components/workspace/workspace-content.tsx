"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import { Chapter, Subject } from "@/features/syllabus/services/syllabus";
import { cn } from "@/lib/utils";
import { OverviewTab } from "./overview-tab";
import { FormulasTab } from "./formulas-tab";
import { NotesTab } from "./notes-tab";
import { ChapterGuideTab } from "./components/chapter-guide-tab";
import { getChapterGuide } from "@/features/study/data/chapter-guide";
import { useAiAssistant } from "@/features/ai-assistant/context/ai-assistant-context";
import { BookMarked, Play, Square } from "lucide-react";
import { BOOKMARKS_CHANGED, getUserBookmarks, saveChapterBookmark } from "@/features/study/services/bookmarks.service";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useStudySession } from "@/features/study/context/study-session-context";
import { dispatchInteractionSound } from "@/lib/sound-engine";
import { getPhysicsChapterDataset } from "@/features/study/services/physics-knowledge.service";
import { ChapterNotesViewer } from "./components/chapter-notes-viewer";
import { ChapterDerivationsViewer } from "./components/chapter-derivations-viewer";
import { ChapterGraphsViewer } from "./components/chapter-graphs-viewer";
import { ChapterRevisionViewer } from "./components/chapter-revision-viewer";

const PRIMARY_SECTIONS = new Set(["overview", "notes", "formulas", "practice"]);

interface WorkspaceContentProps {
  chapter: Chapter;
  subject: Subject;
}

export function WorkspaceContent({ chapter, subject }: WorkspaceContentProps) {
  const [activeTab, setActiveTab] = useState("overview");
  const { openWithPrompt } = useAiAssistant();
  const guide = getChapterGuide(chapter.slug);

  const { startSession, endSession, isActive, chapterId } = useStudySession();
  const isChapterSession = isActive && chapterId === chapter.id;

  const dataset = useMemo(() => {
    return getPhysicsChapterDataset(chapter.slug) || getPhysicsChapterDataset(chapter.id);
  }, [chapter.slug, chapter.id]);

  const tabs = useMemo(() => {
    const list = [
      { id: "overview", label: "Overview" },
      { id: "notes", label: "Notes" },
      { id: "formulas", label: "Formula Sheet" },
    ];

    if (guide || dataset) {
      list.push(
        { id: "derivations", label: "Derivations" },
        { id: "graphs", label: "Graphs & Models" },
        { id: "revision", label: "Quick Revision" },
      );
    }

    list.push(
      { id: "practice", label: "Practice" },
      { id: "pyqs", label: "PYQs" },
      { id: "flashcards", label: "Flashcards" },
      { id: "ai", label: "AI Tutor" }
    );

    return list;
  }, [dataset, guide]);

  const sectionName = tabs.find(({ id }) => id === activeTab)?.label ?? "Chapter";

  function selectSection(id: string) {
    dispatchInteractionSound("ui.tab");
    setActiveTab(id);
  }

  return (
    <main className="flex min-h-0 min-w-0 flex-1 flex-col bg-background">
      <header className="shrink-0 border-b border-border bg-background">
        <div className="mx-auto max-w-6xl space-y-3 px-3 pt-4 sm:px-6 sm:pt-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="app-page-title break-words">{chapter.title}</h1>
              <p className="app-copy mt-1">Chapter {chapter.order_index} · {chapter.difficulty} · {chapter.estimated_study_time} · {chapter.status}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ChapterBookmark key={chapter.id} chapter={chapter} />
              <Button type="button" onClick={() => isChapterSession ? void endSession() : startSession(subject.id, chapter.id)}
                variant={isChapterSession ? "secondary" : "default"}
              >
                {isChapterSession ? <Square aria-hidden /> : <Play aria-hidden />}
                {isChapterSession ? "End session" : "Start session"}
              </Button>
            </div>
          </div>
          <nav aria-label="Chapter sections" className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <label className="w-full sm:hidden">
              <span className="sr-only">Chapter section</span>
              <select value={activeTab} onChange={(event) => selectSection(event.target.value)}
                className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm">
                {tabs.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
            <div className="hidden min-w-0 flex-wrap gap-1 sm:flex">
              {tabs.filter(({ id }) => PRIMARY_SECTIONS.has(id)).map(({ id, label }) => (
                <button key={id} type="button" aria-pressed={activeTab === id} onClick={() => selectSection(id)}
                  className="min-h-9 rounded-lg px-2 text-sm font-medium text-muted-foreground hover:bg-surface-hover hover:text-foreground aria-pressed:bg-accent/15 aria-pressed:text-accent sm:px-3"
                >{label}</button>
              ))}
            </div>
            <label className="hidden max-w-full sm:block">
              <span className="sr-only">More chapter sections</span>
              <select
                value={PRIMARY_SECTIONS.has(activeTab) ? "" : activeTab}
                onChange={(event) => selectSection(event.target.value || "overview")}
                className="min-h-9 max-w-full rounded-lg border border-border bg-card px-2 text-sm"
              >
                <option value="">More sections</option>
                {tabs.filter(({ id }) => !PRIMARY_SECTIONS.has(id)).map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
          </nav>
        </div>
      </header>

      <section key={activeTab} aria-label={sectionName} data-lenis-prevent className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto max-w-6xl px-3 py-4 sm:px-6 sm:py-6">
          {activeTab === "overview" && (
            <OverviewTab chapter={chapter} subject={subject} />
          )}

          {activeTab === "notes" && (
            <div className="space-y-6">
              {dataset ? <ChapterNotesViewer dataset={dataset} /> : <ChapterGuideTab slug={chapter.slug} mode="notes" />}
              <section aria-label="Personal notes">
                <NotesTab chapter={chapter} subject={subject} />
              </section>
            </div>
          )}

          {activeTab === "formulas" && <FormulasTab chapter={chapter} subject={subject} />}

          {activeTab === "derivations" && (
            <div className="space-y-6">
              {Boolean(dataset?.derivations.length) && dataset && <ChapterDerivationsViewer dataset={dataset} />}
              <ChapterGuideTab slug={chapter.slug} mode="derivations" />
            </div>
          )}

          {activeTab === "graphs" && (
            <div className="space-y-6">
              <ChapterGuideTab slug={chapter.slug} mode="graphs" />
              {Boolean(dataset?.graphs.length) && dataset && <ChapterGraphsViewer dataset={dataset} />}
            </div>
          )}

          {activeTab === "revision" && (
            <div className="space-y-6">
              {dataset && <ChapterRevisionViewer dataset={dataset} />}
              <ChapterGuideTab slug={chapter.slug} mode="revision" />
            </div>
          )}

          {activeTab === "practice" && <ChapterGuideTab slug={chapter.slug} mode="practice" />}
          {activeTab === "flashcards" && <ChapterGuideTab slug={chapter.slug} mode="flashcards" />}

          {activeTab === "pyqs" && <section className="app-panel app-panel-padding space-y-3">
            <h2 className="app-section-title">Official past-paper sources</h2>
            <p className="app-copy">Look for questions about {chapter.title} in the official exam papers.</p>
            <ul className="space-y-2 text-sm text-accent">
              <li><a className="underline" href="https://jeemain.nta.nic.in/">JEE Main official site</a></li>
              <li><a className="underline" href="https://jeeadv.ac.in/archive.html">JEE Advanced paper archive</a></li>
            </ul>
          </section>}

          {activeTab === "ai" && <section className="app-panel app-panel-padding space-y-3">
            <h2 className="app-section-title">AI Tutor for {chapter.title}</h2>
            <p className="app-copy">Ask for a concept explanation or help with a problem from this chapter.</p>
            <Button type="button" onClick={() => openWithPrompt("", { subject: subject.name, chapter: chapter.title })}>Open AI Tutor</Button>
          </section>}
        </div>
      </section>
    </main>
  );
}

function ChapterBookmark({ chapter }: { chapter: Chapter }) {
  const [saved, setSaved] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);

  useEffect(() => {
    let revision = 0;
    const reload = () => {
      const request = ++revision;
      void getUserBookmarks(chapter.id).then((items) => {
        if (request === revision) setSaved(items.some((item) => item.item_type === "chapter" && item.item_id === chapter.id));
      });
    };
    reload();
    window.addEventListener(BOOKMARKS_CHANGED, reload);
    return () => {
      revision++;
      window.removeEventListener(BOOKMARKS_CHANGED, reload);
    };
  }, [chapter.id]);

  async function toggle() {
    if (saved === null || pending.current) return;
    pending.current = true;
    setSaving(true);
    try {
      await saveChapterBookmark(chapter.id, chapter.title, !saved);
      setSaved(!saved);
      toast.success(saved ? "Chapter bookmark removed" : "Chapter saved to Bookmarks");
    } catch {
      toast.error("Couldn’t update the bookmark. Try again.");
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return (
    <Button
      type="button"
      variant={saved ? "secondary" : "outline"}
      className="rounded-full gap-2"
      disabled={saved === null || saving}
      aria-pressed={saved ?? false}
      aria-label="Bookmark chapter"
      onClick={() => void toggle()}
    >
      <BookMarked aria-hidden className={cn("size-4", saved && "fill-current")} />
      {saving ? "Saving…" : saved ? "Bookmarked" : "Bookmark"}
    </Button>
  );
}

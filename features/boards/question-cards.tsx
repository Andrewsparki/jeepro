"use client";

import { useEffect, useMemo, useState } from "react";
import { BookmarkCheck, RotateCcw } from "lucide-react";

const REVIEW_STORAGE_KEY = "jeepro:boards-question-review:v1";
type ReviewState = Record<string, "review" | "mastered">;

export interface PracticeQuestion {
  id: string;
  source: string;
  marks: number;
  suggested: boolean;
  text: string;
  images: string[];
  parts: { text: string; image?: string }[];
}

export function QuestionCards({ questions }: { questions: PracticeQuestion[] }) {
  const [marks, setMarks] = useState(0);
  const [limit, setLimit] = useState(20);
  const [reviewState, setReviewState] = useState<ReviewState>(() => {
    if (typeof window === "undefined") return {};
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(REVIEW_STORAGE_KEY) ?? "{}");
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? Object.fromEntries(Object.entries(parsed).filter(([, value]) => value === "review" || value === "mastered")) as ReviewState
        : {};
    } catch {
      return {};
    }
  });
  const [reviewOnly, setReviewOnly] = useState(false);
  const [storageReady] = useState(true);
  const questionIds = useMemo(() => new Set(questions.map(({ id }) => id)), [questions]);

  useEffect(() => {
    if (!storageReady) return;
    try {
      const existing: unknown = JSON.parse(localStorage.getItem(REVIEW_STORAGE_KEY) ?? "{}");
      const merged: Record<string, unknown> = existing && typeof existing === "object" && !Array.isArray(existing)
        ? { ...existing }
        : {};
      for (const id of questionIds) delete merged[id];
      Object.assign(merged, reviewState);
      localStorage.setItem(REVIEW_STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // Browser storage is optional; this page remains fully usable without it.
    }
  }, [questionIds, reviewState, storageReady]);

  const options = [...new Set(questions.map((question) => question.marks))].sort((a, b) => a - b);
  const filtered = questions.filter((question) => (!marks || question.marks === marks) && (!reviewOnly || reviewState[question.id] === "review"));
  const reviewCount = questions.filter(({ id }) => reviewState[id] === "review").length;

  function setQuestionState(id: string, value: "review" | "mastered" | null) {
    setReviewState((current) => {
      const next = { ...current };
      if (value) next[id] = value;
      else delete next[id];
      return next;
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex w-fit items-center gap-3 text-sm font-medium">
          Mark value
          <select value={marks} onChange={(event) => { setMarks(Number(event.target.value)); setLimit(20); }} className="rounded-lg border border-border bg-background p-2">
            <option value="0">All marks</option>
            {options.map((value) => <option key={value} value={value}>{value} {value === 1 ? "mark" : "marks"}</option>)}
          </select>
        </label>
        <button type="button" aria-pressed={reviewOnly} onClick={() => { setReviewOnly((value) => !value); setLimit(20); }} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-background">
          <BookmarkCheck size={16} aria-hidden /> Review list ({reviewCount}){reviewOnly ? " · showing" : ""}
        </button>
      </div>
      <p aria-live="polite" className="text-sm text-muted-foreground">{filtered.length} {reviewOnly ? "questions to review" : "questions"}</p>
      {(marks === 0 || marks === 1) && <details className="text-sm">
        <summary className="cursor-pointer font-medium">Assertion and reason answer choices</summary>
        <ol type="A" className="ml-5 mt-2 list-[upper-alpha] space-y-1">
          <li>Both A and R are true, and R explains A.</li>
          <li>Both A and R are true, and R does not explain A.</li>
          <li>A is true and R is false.</li>
          <li>A is false and R is true.</li>
        </ol>
      </details>}
      {filtered.slice(0, limit).map((question) => (
        <article key={question.id} className="space-y-3 rounded-lg border border-border bg-background p-4">
          <header className="flex flex-wrap justify-between gap-2 text-sm">
            <h3 className="font-semibold">{question.id}</h3>
            <span>{question.marks} {question.marks === 1 ? "mark" : "marks"}{question.suggested ? " (suggested)" : ""}</span>
          </header>
          {question.source && <p className="text-sm text-muted-foreground">{question.source}</p>}
          {question.parts.map((part, index) => part.image ? (
            // eslint-disable-next-line @next/next/no-img-element -- authenticated images are served directly
            <img key={index} src={"/dashboard/boards/files/mathematics?question=" + part.image} loading="lazy" className="h-auto w-full rounded bg-white" alt={part.text || "Original question content for " + question.id} />
          ) : <p key={index} className="whitespace-pre-line">{part.text}</p>)}
          <footer className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <button type="button" aria-pressed={reviewState[question.id] === "review"} onClick={() => setQuestionState(question.id, reviewState[question.id] === "review" ? null : "review")} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-background aria-pressed:border-amber-400/50 aria-pressed:text-amber-300">
              <BookmarkCheck size={16} aria-hidden /> {reviewState[question.id] === "review" ? "Saved for review" : "Review later"}
            </button>
            {reviewState[question.id] === "review" && <button type="button" onClick={() => setQuestionState(question.id, "mastered")} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-emerald-300 hover:bg-emerald-400/10">
              <RotateCcw size={15} aria-hidden /> Mark mastered
            </button>}
            {reviewState[question.id] === "mastered" && <button type="button" onClick={() => setQuestionState(question.id, "review")} className="min-h-10 rounded-lg px-3 py-2 text-sm font-medium text-emerald-300 hover:bg-emerald-400/10">Mastered · undo</button>}
          </footer>
        </article>
      ))}
      {reviewOnly && filtered.length === 0 && <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No questions are in your review list yet. Save one with “Review later” as you practise.</p>}
      {limit < filtered.length && <button type="button" className="rounded-lg border border-border px-4 py-2 text-sm font-medium" onClick={() => setLimit(limit + 20)}>Show more questions</button>}
    </div>
  );
}

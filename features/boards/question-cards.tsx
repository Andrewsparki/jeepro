"use client";

import { useState } from "react";
import { BookmarkCheck, RotateCcw } from "lucide-react";

import { attemptKey, daysKey, reviewKey, updateRecord, useRecord, type Attempt } from "./study-storage";
import { getLocalISTDateString } from "@/lib/date-utils";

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
  const reviewState = useRecord<"review" | "mastered">(reviewKey);
  const [reviewOnly, setReviewOnly] = useState(false);
  const [warmup, setWarmup] = useState(false);
  const options = [...new Set(questions.map((question) => question.marks))].sort((a, b) => a - b);
  const pool = warmup ? questions.filter(({ marks, images }) => marks === 1 && images.length === 0).slice(0, 5) : questions;
  const filtered = pool.filter((question) => (!marks || question.marks === marks) && (!reviewOnly || reviewState[question.id] === "review"));
  const reviewCount = questions.filter(({ id }) => reviewState[id] === "review").length;

  function setQuestionState(id: string, value: "review" | "mastered" | null) {
    updateRecord(reviewKey, id, value);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" aria-pressed={warmup} className="rounded-lg border px-3 py-2 text-sm" onClick={() => {
          setWarmup(!warmup);
          setMarks(0);
          setReviewOnly(false);
          setLimit(20);
        }}>{warmup ? "Exit warmup" : "One-mark warmup"}</button>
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
          <AttemptForm id={question.id} />
        </article>
      ))}
      {warmup && pool.length === 0 && <p>No short text questions are available for this warmup.</p>}
      {reviewOnly && filtered.length === 0 && <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No questions are in your review list yet. Save one with “Review later” as you practise.</p>}
      {limit < filtered.length && <button type="button" className="rounded-lg border border-border px-4 py-2 text-sm font-medium" onClick={() => setLimit(limit + 20)}>Show more questions</button>}
    </div>
  );
}

function AttemptForm({ id }: { id: string }) {
  const [confidence, setConfidence] = useState(0);
  const attempts = useRecord<Attempt>(attemptKey);
  const previous = attempts[id];
  return (
    <details className="text-sm">
      <summary className="cursor-pointer">Log an attempt{previous ? " · " + (previous.correct ? "Correct" : previous.reason) : ""}</summary>
      <form className="mt-3 flex flex-wrap items-end gap-3" onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const reason = String(form.get("result"));
        const day = getLocalISTDateString();
        if (updateRecord(attemptKey, id, {
          day,
          confidence,
          correct: reason === "Correct",
          reason,
        })) {
          updateRecord(daysKey, day, true);
          if (reason !== "Correct") updateRecord(reviewKey, id, "review");
          setConfidence(0);
        }
      }}>
        <label className="grid gap-1">Confidence before checking
          <select className="rounded border bg-background p-2" value={confidence} onChange={(event) => setConfidence(Number(event.target.value))}>
            <option value={0}>Choose confidence</option>
            <option value={1}>Low</option>
            <option value={2}>Medium</option>
            <option value={3}>High</option>
          </select>
        </label>
        {confidence > 0 && <>
          <label className="grid gap-1">Result after checking your answer
            <select name="result" defaultValue="" required className="rounded border bg-background p-2">
              <option value="" disabled>Choose result</option>
              {["Correct", "Concept gap", "Calculation slip", "Misread question", "Time pressure", "Other mistake"].map((result) => <option key={result}>{result}</option>)}
            </select>
          </label>
          <button className="rounded border px-3 py-2">Save attempt</button>
        </>}
      </form>
    </details>
  );
}

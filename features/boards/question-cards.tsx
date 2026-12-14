"use client";

import { useState } from "react";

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
  const options = [...new Set(questions.map((question) => question.marks))].sort((a, b) => a - b);
  const filtered = questions.filter((question) => !marks || question.marks === marks);
  return (
    <div className="space-y-4">
      <label className="flex w-fit items-center gap-3 text-sm font-medium">
        Mark value
        <select value={marks} onChange={(event) => { setMarks(Number(event.target.value)); setLimit(20); }} className="rounded-lg border border-border bg-background p-2">
          <option value="0">All marks</option>
          {options.map((value) => <option key={value} value={value}>{value} {value === 1 ? "mark" : "marks"}</option>)}
        </select>
      </label>
      <p className="text-sm text-muted-foreground">{filtered.length} questions</p>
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
        </article>
      ))}
      {limit < filtered.length && <button type="button" className="rounded-lg border border-border px-4 py-2 text-sm font-medium" onClick={() => setLimit(limit + 20)}>Show more questions</button>}
    </div>
  );
}

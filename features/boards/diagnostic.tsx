"use client";

import { useState } from "react";
import Link from "next/link";
import type { PracticeQuestion } from "./question-cards";

type Item = { chapter: string; title: string; question: PracticeQuestion };
const action = "rounded-lg border border-border px-4 py-2 hover:border-accent";

export function Diagnostic({ items }: { items: Item[] }) {
  const [results, setResults] = useState<boolean[]>([]);
  const current = items[results.length];
  if (!items.length) return <p>No diagnostic questions are available.</p>;

  return (
    <main className="mx-auto max-w-3xl space-y-5 pb-12">
      <Link href="/dashboard/boards" className="text-accent hover:underline">Back to Boards Practice</Link>
      <h1 className="text-3xl font-bold">Mathematics diagnostic</h1>
      <p>Try one short question per included chapter. Self-assess each response to get chapters to revisit.</p>
      {current ? (
        <section key={current.chapter} aria-label={current.title} className="space-y-4 rounded-xl border border-border bg-surface p-5">
          <p aria-live="polite" className="text-sm text-muted-foreground">Question {results.length + 1} of {items.length}</p>
          <h2 className="text-xl font-semibold">{current.title}</h2>
          {current.question.parts.map(({ text }, index) => <p key={index} className="whitespace-pre-line">{text}</p>)}
          <div className="flex flex-wrap gap-2">
            <button className={action} onClick={() => setResults([...results, true])}>I solved it</button>
            <button className={action} onClick={() => setResults([...results, false])}>I need more practice</button>
          </div>
        </section>
      ) : (
        <section aria-live="polite" className="space-y-4 rounded-xl border border-border bg-surface p-5">
          <h2 className="text-xl font-semibold">Chapters to revisit</h2>
          <p>You reported solving {results.filter(Boolean).length} of {items.length} questions.</p>
          {results.every(Boolean) ? <p>Try the timed Mathematics paper for a longer check.</p> : (
            <ul className="space-y-2">
              {items.filter((_, index) => !results[index]).map(({ chapter, title }) => (
                <li key={chapter}><Link className="text-accent underline" href={"/dashboard/boards/mathematics/" + chapter}>{title}</Link></li>
              ))}
            </ul>
          )}
          <button className={action} onClick={() => setResults([])}>Restart diagnostic</button>
        </section>
      )}
    </main>
  );
}

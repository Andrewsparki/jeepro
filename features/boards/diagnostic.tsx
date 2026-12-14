"use client";

import { useState } from "react";
import Link from "next/link";

type Item = { chapter: string; title: string; prompt: string; options: string[]; answer: string; explanation: string };
const action = "rounded-lg border border-border px-4 py-2 hover:border-accent";

export function Diagnostic({ items }: { items: Item[] }) {
  const [results, setResults] = useState<boolean[]>([]);
  const [choice, setChoice] = useState("");
  const current = items[results.length];
  if (!items.length) return <p>No diagnostic questions are available.</p>;

  return (
    <main className="mx-auto max-w-3xl space-y-5 pb-12">
      <Link href="/dashboard/boards" className="text-accent hover:underline">Back to Boards Practice</Link>
      <h1 className="text-3xl font-bold">Mathematics diagnostic</h1>
      <p>Try one short question per included chapter. Check your answers and get chapters to revisit.</p>
      {current ? (
        <section key={current.chapter} aria-label={current.title} className="space-y-4 rounded-xl border border-border bg-surface p-5">
          <p aria-live="polite" className="text-sm text-muted-foreground">Question {results.length + 1} of {items.length}</p>
          <h2 className="text-xl font-semibold">{current.title}</h2>
          <p className="whitespace-pre-line">{current.prompt}</p>
          <div className="grid gap-2">
            {current.options.map((option) => <button type="button" key={option} className={action + " text-left"} disabled={Boolean(choice)} onClick={() => setChoice(option.charAt(1))}>{option}</button>)}
          </div>
          {choice && <div className="space-y-2" aria-live="polite">
            <p className="font-medium">{choice === current.answer ? "Correct." : "The correct answer is " + current.answer + "."}</p>
            <p>{current.explanation}</p>
            <button className={action} onClick={() => {
              setResults([...results, choice === current.answer]);
              setChoice("");
            }}>{results.length + 1 === items.length ? "See results" : "Next question"}</button>
          </div>}
        </section>
      ) : (
        <section aria-live="polite" className="space-y-4 rounded-xl border border-border bg-surface p-5">
          <h2 className="text-xl font-semibold">Chapters to revisit</h2>
          <p>You answered {results.filter(Boolean).length} of {items.length} questions correctly.</p>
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

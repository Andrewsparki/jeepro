"use client";

import Link from "next/link";
import { useState } from "react";
import { getLocalISTDateString } from "@/lib/date-utils";
import { QuestionCards, type PracticeQuestion } from "./question-cards";
import { attemptKey, daysKey, notesKey, reviewKey, setsKey, updateRecord, useRecord, type Attempt } from "./study-storage";

const panel = "space-y-4 rounded-xl border border-border bg-surface p-5";
const field = "rounded-lg border border-border bg-background p-2";
const action = "rounded-lg border border-border px-4 py-2 hover:border-accent";

export function StudyTools() {
  const attempts = Object.values(useRecord<Attempt>(attemptKey));
  const notes = useRecord<{ learned: string; next: string; day: string }>(notesKey);
  const today = getLocalISTDateString();
  const recordedDays = useRecord<boolean>(daysKey);
  const days = [...new Set([...Object.keys(recordedDays), ...attempts.map(({ day }) => day)])];
  return (
    <main className="mx-auto max-w-4xl space-y-6 pb-12">
      <Link className="text-accent hover:underline" href="/dashboard/boards">Back to Boards Practice</Link>
      <h1 className="text-3xl font-bold">Study tools</h1>
      <section className={panel}>
        <h2 className="text-xl font-semibold">Practice and review</h2>
        <Link className="text-accent underline" href="/dashboard/boards/practice-library">Open the review list and build question sets</Link>
        <p>Active practice days this month: {days.filter((day) => day.startsWith(today.slice(0, 7))).length}. Missed days do not reset this count.</p>
        <dl className="grid gap-2 sm:grid-cols-3">
          {[1, 2, 3].map((confidence) => {
            const group = attempts.filter((item) => item.confidence === confidence);
            return <div key={confidence}>
              <dt>{["Low", "Medium", "High"][confidence - 1]} confidence</dt>
              <dd>{group.length ? group.filter(({ correct }) => correct).length + " of " + group.length + " correct" : "No attempts"}</dd>
            </div>;
          })}
        </dl>
        <p className="text-sm text-muted-foreground">Accuracy uses your latest self-checked attempt per question.</p>
      </section>
      <section className={panel}>
        <h2 className="text-xl font-semibold">Study session notes</h2>
        <form className="grid gap-3" onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const data = new FormData(form);
          const learned = String(data.get("learned")).trim();
          const next = String(data.get("next")).trim();
          if ((learned || next) && updateRecord(notesKey, crypto.randomUUID(), { learned, next, day: today })) form.reset();
        }}>
          <label className="grid gap-1">What I learned<textarea name="learned" maxLength={2000} className={field} /></label>
          <label className="grid gap-1">What’s next<textarea name="next" maxLength={2000} className={field} /></label>
          <button className={action}>Save session note</button>
        </form>
        <ul className="space-y-3">
          {Object.entries(notes).reverse().map(([id, note]) => <li key={id} className="space-y-1 border-t pt-3">
            <time dateTime={note.day}>{note.day}</time>
            {note.learned && <p className="whitespace-pre-wrap break-words">Learned: {note.learned}</p>}
            {note.next && <p className="whitespace-pre-wrap break-words">Next: {note.next}</p>}
            <button className={action} onClick={() => updateRecord(notesKey, id, null)}>Delete note</button>
          </li>)}
        </ul>
      </section>
      <p className="text-sm text-muted-foreground">Boards notes and practice records are stored in this browser. Download them from Settings → Data &amp; Privacy.</p>
    </main>
  );
}

export function PracticeLibrary({ questions, chapters }: { questions: PracticeQuestion[]; chapters: Record<string, string[]> }) {
  const review = useRecord<"review" | "mastered">(reviewKey);
  const sets = useRecord<{ name: string; ids: string[] }>(setsKey);
  const [active, setActive] = useState("");
  const [chapter, setChapter] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [limit, setLimit] = useState(30);
  const saved = questions.filter(({ id }) => review[id] === "review");
  const matches = saved.filter(({ id, text }) =>
    (!chapter || chapters[chapter]?.includes(id)) && (id + " " + text).toLowerCase().includes(search.trim().toLowerCase()));
  const current = active ? questions.filter(({ id }) => sets[active]?.ids.includes(id)) : matches;

  return (
    <main className="mx-auto max-w-4xl space-y-6 pb-12">
      <Link className="text-accent hover:underline" href="/dashboard/boards/study-tools">Back to study tools</Link>
      <h1 className="text-3xl font-bold">Review list and question sets</h1>
      <section className={panel}>
        <label className="grid gap-1">Practise
          <select value={active} className={field} onChange={(event) => setActive(event.target.value)}>
            <option value="">Saved for review ({saved.length})</option>
            {Object.entries(sets).map(([id, set]) => <option key={id} value={id}>{set.name}</option>)}
          </select>
        </label>
        {active ? <button className={action} onClick={() => {
          if (updateRecord(setsKey, active, null)) setActive("");
        }}>Delete this set</button> : <>
          <label className="grid gap-1">Chapter
            <select className={field} value={chapter} onChange={(event) => { setChapter(event.target.value); setLimit(30); }}>
              <option value="">All chapters</option>
              {Object.keys(chapters).map((id) => <option key={id} value={id}>{id.replaceAll("-", " ")}</option>)}
            </select>
          </label>
          <label className="grid gap-1">Find saved questions
            <input className={field} value={search} onChange={(event) => { setSearch(event.target.value); setLimit(30); }} />
          </label>
          {matches.length > 0 && <details>
            <summary className="cursor-pointer">Build a question set ({selected.length} selected)</summary>
            <ul className="my-3 max-h-72 space-y-2 overflow-auto">
              {matches.slice(0, limit).map(({ id, text }) => <li key={id}>
                <label className="flex gap-2">
                  <input type="checkbox" checked={selected.includes(id)} onChange={(event) => {
                    setSelected(event.target.checked ? [...selected, id] : selected.filter((item) => item !== id));
                  }} />
                  <span>{id}{text && " · " + text.slice(0, 110)}</span>
                </label>
              </li>)}
            </ul>
            {matches.length > limit && <button className={action} onClick={() => setLimit(limit + 30)}>Show more choices</button>}
            <form className="mt-3 flex flex-wrap gap-2" onSubmit={(event) => {
              event.preventDefault();
              const name = String(new FormData(event.currentTarget).get("name")).trim();
              if (!name || !selected.length) return;
              const id = crypto.randomUUID();
              if (updateRecord(setsKey, id, { name, ids: selected })) {
                setActive(id);
                setSelected([]);
              }
            }}>
              <input name="name" aria-label="Set name" placeholder="Set name" className={field} required maxLength={80} />
              <button className={action} disabled={!selected.length}>Save set</button>
            </form>
          </details>}
        </>}
      </section>
      {current.length > 0 ? <QuestionCards key={active || chapter} questions={current} /> : <p>No matching questions. Use “Review later” on a question card to add it here.</p>}
    </main>
  );
}

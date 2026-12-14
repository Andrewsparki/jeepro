"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { boardSubjects } from "./data/boards";
import { getLocalISTDateString } from "@/lib/date-utils";
import { QuestionCards, type PracticeQuestion } from "./question-cards";
import { attemptKey, daysKey, notesKey, planKey, reviewKey, setsKey, updateRecord, useRecord, type Attempt } from "./study-storage";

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
      <WeeklyPlan />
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
  const attempts = useRecord<Attempt>(attemptKey);
  const [marks, setMarks] = useState(0);
  const [quiz, setQuiz] = useState<PracticeQuestion[] | null>(null);
  const saved = questions.filter(({ id }) => review[id] === "review");
  const today = getLocalISTDateString();
  const due = saved.filter(({ id }) => !attempts[id] || attempts[id].day < today);
  const pool = active === "bank" ? questions : active === "due" ? due : saved;
  const matches = pool.filter(({ id, text, marks: value }) =>
    (!marks || marks === value) &&
    (!chapter || chapters[chapter]?.includes(id)) && (id + " " + text).toLowerCase().includes(search.trim().toLowerCase()));
  const browsing = !active || active === "bank" || active === "due";
  const current = quiz ?? (browsing ? matches : questions.filter(({ id }) => sets[active]?.ids.includes(id)));
  const weakChapters = Object.entries(chapters)
    .filter(([id]) => id !== "timed-practice-paper")
    .map(([id, ids]) => {
      const logged = ids.flatMap((key) => attempts[key] ? [attempts[key]] : []);
      return { id, total: logged.length, missed: logged.filter(({ correct }) => !correct).length };
    }).filter(({ missed }) => missed > 0)
    .sort((a, b) => b.missed - a.missed)
    .slice(0, 5);

  return (
    <main className="mx-auto max-w-4xl space-y-6 pb-12">
      <Link className="text-accent hover:underline" href="/dashboard/boards/study-tools">Back to study tools</Link>
      <h1 className="text-3xl font-bold">Mathematics practice library</h1>
      {weakChapters.length > 0 && <section className={panel}>
        <h2 className="text-lg font-semibold">Chapters to revisit</h2>
        <ul className="space-y-2">{weakChapters.map(({ id, total, missed }) => <li key={id}>
          <Link className="text-accent underline" href={"/dashboard/boards/mathematics/" + id}>{id.replaceAll("-", " ")}</Link> · {missed} of {total} attempted questions missed
        </li>)}</ul>
      </section>}
      <section className={panel}>
        <label className="grid gap-1">Practise
          <select value={active} className={field} onChange={(event) => { setActive(event.target.value); setQuiz(null); }}>
            <option value="">Saved for review ({saved.length})</option>
            <option value="due">Ready to retry ({due.length})</option>
            <option value="bank">Full question bank</option>
            {Object.entries(sets).map(([id, set]) => <option key={id} value={id}>{set.name}</option>)}
          </select>
        </label>
        {!browsing ? <button className={action} onClick={() => {
          if (updateRecord(setsKey, active, null)) setActive("");
        }}>Delete this set</button> : <>
          <label className="grid gap-1">Chapter
            <select className={field} value={chapter} onChange={(event) => { setChapter(event.target.value); setLimit(30); setQuiz(null); }}>
              <option value="">All chapters</option>
              {Object.keys(chapters).map((id) => <option key={id} value={id}>{id.replaceAll("-", " ")}</option>)}
            </select>
          </label>
          <label className="grid gap-1">Search by question ID or text
            <input className={field} value={search} onChange={(event) => { setSearch(event.target.value); setLimit(30); setQuiz(null); }} />
          </label>
          <label className="grid gap-1">Mark value
            <select className={field} value={marks} onChange={(event) => { setMarks(Number(event.target.value)); setQuiz(null); setLimit(30); }}>
              <option value={0}>All marks</option>
              {[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <div className="flex flex-wrap gap-2">
            <button className={action} disabled={!matches.length} onClick={() => {
              const sample = matches.slice();
              for (let index = 0; index < Math.min(5, sample.length); index++) {
                const pick = index + Math.floor(Math.random() * (sample.length - index));
                [sample[index], sample[pick]] = [sample[pick], sample[index]];
              }
              setQuiz(sample.slice(0, 5));
            }}>Generate a five-question drill</button>
            {quiz && <button className={action} onClick={() => setQuiz(null)}>Exit drill</button>}
          </div>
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
                setQuiz(null);
                setSelected([]);
              }
            }}>
              <input name="name" aria-label="Set name" placeholder="Set name" className={field} required maxLength={80} />
              <button className={action} disabled={!selected.length}>Save set</button>
            </form>
          </details>}
        </>}
      </section>
      {current.length > 0 ? <QuestionCards key={quiz?"drill":[active,chapter,search,marks].join(":")} questions={current} /> : <p>No matching questions. Use “Review later” on a question card to add it here.</p>}
    </main>
  );
}


type Plan = { exam: string; minutes: number; days: number[]; chapters: string[] };

function WeeklyPlan() {
  const plan = useRecord<Plan>(planKey).current;
  const completed = useRecord<boolean>(planKey + ":done");
  const formId = useId();
  const today = getLocalISTDateString();
  const chapters = boardSubjects.flatMap(({ id, chapters }) =>
    chapters.map((chapter) => ({ key: id + "/" + chapter.id, title: chapter.title })));
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const remaining = (plan?.chapters ?? []).filter((key) => !completed[key]);
  const nextDates = [];
  if (plan) {
    const start = Date.parse(today + "T00:00:00Z");
    for (let offset = 0; offset < 7; offset++) {
      const date = new Date(start + offset * 86400000);
      const day = date.toISOString().slice(0, 10);
      if (day <= plan.exam && plan.days.includes(date.getUTCDay())) nextDates.push(day);
    }
  }
  return <section className={panel}>
    <h2 className="text-xl font-semibold">Weekly study plan</h2>
    <p className="text-sm text-muted-foreground">Pick chapters and study days. Unfinished chapters stay in the queue as the week moves forward.</p>
    <form key={JSON.stringify(plan)} className="grid gap-3" onSubmit={(event) => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const days = data.getAll("weekday").map(Number);
      const selected = data.getAll("chapter").map(String);
      if (!days.length || !selected.length) {
        event.currentTarget.querySelector("output")!.textContent = "Pick at least one study day and chapter.";
        return;
      }
      updateRecord(planKey, "current", { exam: String(data.get("exam")), minutes: Number(data.get("minutes")), days, chapters: selected });
    }}>
      <label className="grid gap-1">Exam date<input className={field} type="date" name="exam" min={today} defaultValue={plan?.exam} required /></label>
      <label className="grid gap-1">Minutes per study day<input className={field} type="number" name="minutes" min={15} max={600} defaultValue={plan?.minutes ?? 30} required /></label>
      <fieldset className="flex flex-wrap gap-3">
        <legend>Study days</legend>
        {weekdays.map((day, index) => <label key={day}>
          <input type="checkbox" name="weekday" value={index} defaultChecked={plan?.days.includes(index) ?? (index > 0 && index < 6)} /> {day}
        </label>)}
      </fieldset>
      <label htmlFor={formId}>Chapters to schedule</label>
      <select id={formId} name="chapter" className={field} multiple required defaultValue={plan?.chapters ?? []}>
        {chapters.map(({ key, title }) => <option key={key} value={key}>{title}</option>)}
      </select>
      <output aria-live="polite" />
      <button className={action}>Save weekly plan</button>
    </form>
    {plan && <div className="space-y-3">
      <h3 className="font-semibold">Next seven days · exam {plan.exam}</h3>
      {!remaining.length && <p>All selected chapters are complete.</p>}
      {remaining.length > 0 && !nextDates.length && <p>No scheduled study days in the next seven days before the exam.</p>}
      <ol className="space-y-2">
        {nextDates.slice(0, remaining.length).map((day, index) => {
          const key = remaining[index];
          return <li key={day} className="flex flex-wrap items-center gap-2">
            <time dateTime={day}>{day}</time> · {plan.minutes} min
            <Link className="text-accent underline" href={"/dashboard/boards/" + key}>{chapters.find((chapter) => chapter.key === key)?.title}</Link>
            <button className={action} onClick={() => updateRecord(planKey + ":done", key, true)}>Complete</button>
          </li>;
        })}
      </ol>
      {plan.chapters.filter((key) => completed[key]).map((key) => <button key={key} className={action} onClick={() => updateRecord(planKey + ":done", key, null)}>
        Reopen {chapters.find((chapter) => chapter.key === key)?.title}
      </button>)}
    </div>}
  </section>;
}

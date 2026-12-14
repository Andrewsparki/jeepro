"use client";

import { useEffect, useState } from "react";
import { isCorrect, questions, type Question } from "./questions";
import { updateRecord, useRecord } from "@/features/boards/study-storage";
import { getLocalISTDateString } from "@/lib/date-utils";

const mockKey = "jeepro:jee-mock-history:v1";
const practiceKey = "jeepro:jee-practice-results:v1";
type Outcome = { correct: boolean; at: number };
type MockRecord = { score: number; maximum: number; outcomes: Record<string, Outcome> };

const notebookKey = "jeepro:jee-mistakes:v1";
const panel = "space-y-4 rounded-xl border border-border bg-surface p-5";
const button = "rounded-lg border border-border px-4 py-2 hover:border-accent disabled:opacity-50";
type Review = { day: string; reason: string };

export function JeePractice() {
  const notebook = useRecord<Review>(notebookKey);
  const history = useRecord<MockRecord>(mockKey);
  const practice = useRecord<Outcome>(practiceKey);
  const [subject, setSubject] = useState("");
  const [query, setQuery] = useState("");
  const [retry, setRetry] = useState(false);
  const [paper, setPaper] = useState<{ questions: Question[]; start: number } | null>(null);
  const today = getLocalISTDateString();
  const mocks = Object.entries(history).sort(([a], [b]) => Number(b) - Number(a));
  const latest = { ...practice };
  for (const [, mock] of mocks) {
    for (const [id, outcome] of Object.entries(mock.outcomes)) {
      if (!latest[id] || outcome.at > latest[id].at) latest[id] = outcome;
    }
  }
  const calendarDay = Math.floor(Date.parse(today) / 86400000);
  const rotation = calendarDay % questions.length;
  const rotated = [...questions.slice(rotation), ...questions.slice(0, rotation)];
  const priority = (item: Question) => {
    if (notebook[item.id]?.day < today) return 0;
    if (latest[item.id]?.correct === false) return 1;
    if (!latest[item.id]) return 2;
    return 3;
  };
  const daily = rotated.sort((a, b) => priority(a) - priority(b)).slice(0, 3);
  const available = questions.filter((question) =>
    (!subject || question.subject === subject)
    && (!retry || (notebook[question.id] && notebook[question.id].day < today))
    && (question.topic + " " + question.prompt).toLowerCase().includes(query.trim().toLowerCase()));

  return <div className="mx-auto w-full max-w-4xl space-y-6 pb-12">
    <header className="space-y-2">
      <h1 className="text-3xl font-bold">JEE Practice</h1>
      <p className="text-muted-foreground">Original PCM practice questions and a timed mini mock.</p>
      <a className="text-accent underline" href="https://jeeadv.ac.in/archive.html">Official JEE Advanced question paper archive</a>
    </header>
    {paper ? <MiniMock paper={paper.questions} start={paper.start} onExit={() => setPaper(null)} /> : <>
      <section className={panel}>
        <h2 className="text-xl font-semibold">Daily practice</h2>
        <p className="text-muted-foreground">Prioritizes due retries, missed questions, and questions you haven’t tried.</p>
        <ul className="list-disc space-y-1 pl-5">
          {daily.map(({ id, subject, topic }) => <li key={id}>{subject} · {topic}</li>)}
        </ul>
        <button className={button} onClick={() => setPaper({ questions: daily, start: Date.now() })}>Start daily set</button>
        {mocks.length > 0 && <details>
          <summary className="cursor-pointer">Recent timed sets</summary>
          <ul className="my-2 space-y-1">
            {mocks.slice(0, 10).map(([id, record]) => {
              const day = getLocalISTDateString(new Date(Number(id)));
              return <li key={id}><time dateTime={day}>{day}</time> · {record.score}/{record.maximum} marks</li>;
            })}
          </ul>
        </details>}
      </section>
      <section className={panel}>
        <h2 className="text-xl font-semibold">Question bank</h2>
        <div className="flex flex-wrap gap-3">
          <label className="grid gap-1">Subject
            <select className={button + " bg-background"} value={subject} onChange={(event) => setSubject(event.target.value)}>
              <option value="">All subjects</option>
              {["Physics", "Chemistry", "Mathematics"].map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label className="grid gap-1">Search topic or question
            <input className={button} value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={button} aria-pressed={retry} onClick={() => setRetry(!retry)}>{retry ? "Show bank" : "Retry due mistakes"}</button>
          <button className={button} onClick={() => setPaper({ questions, start: Date.now() })}>Start mixed mini mock</button>
          <button className={button} disabled={!available.length} onClick={() => setPaper({ questions: available.slice(0, 5), start: Date.now() })}>Start filtered drill</button>
        </div>
        <p aria-live="polite">{available.length} questions · {Object.keys(notebook).length} in your mistake notebook</p>
      </section>
      {available.map((question) => <PracticeCard key={question.id} question={question} saved={notebook[question.id]} />)}
      <ProjectileLab />
      <DerivativeLab />
    </>}
  </div>;
}

function AnswerInput({ question, answer, change }: { question: Question; answer: string; change: (value: string) => void }) {
  if (!question.options) return <label className="grid gap-1">Numerical answer
    <input className={button} type="number" step="any" value={answer} onChange={(event) => change(event.target.value)} />
  </label>;
  return <fieldset className="grid gap-2">
    <legend>Choose one answer</legend>
    {question.options.map((option, index) => <label key={option} className="flex min-h-10 items-center gap-2">
      <input type="radio" name={"answer-" + question.id} checked={answer === String(index)} onChange={() => change(String(index))} /> {option}
    </label>)}
  </fieldset>;
}

function PracticeCard({ question, saved }: { question: Question; saved?: Review }) {
  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState(false);
  const [reason, setReason] = useState("Concept gap");
  return <article className={panel}>
    <h3 className="font-semibold">{question.subject} · {question.topic}</h3>
    <p>{question.prompt}</p>
    <AnswerInput question={question} answer={answer} change={(value) => { setAnswer(value); setChecked(false); }} />
    <details><summary className="cursor-pointer">Hint</summary><p>{question.hint}</p></details>
    <button className={button} disabled={!answer} onClick={() => {
      setChecked(true);
      updateRecord(practiceKey, question.id, { at: Date.now(), correct: isCorrect(question, answer) });
    }}>Check answer</button>
    {checked && <p aria-live="polite"><strong>{isCorrect(question, answer) ? "Correct. " : "Incorrect. "}</strong>{question.solution}</p>}
    <div className="flex flex-wrap items-end gap-2">
      <label className="grid gap-1">Reason to revisit
        <select className={button + " bg-background"} value={reason} onChange={(event) => setReason(event.target.value)}>
          {["Concept gap", "Calculation slip", "Misread", "Time pressure", "Skipped"].map((item) => <option key={item}>{item}</option>)}
        </select>
      </label>
      <button className={button} onClick={() => updateRecord(notebookKey, question.id, { day: getLocalISTDateString(), reason })}>Save for tomorrow</button>
      {saved && <button className={button} onClick={() => updateRecord(notebookKey, question.id, null)}>Remove from notebook</button>}
    </div>
  </article>;
}

function MiniMock({ paper, start, onExit }: { paper: Question[]; start: number; onExit: () => void }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flags, setFlags] = useState<string[]>([]);
  const [now, setNow] = useState(start);
  const [entered, setEntered] = useState(start);
  const [seconds, setSeconds] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const deadline = start + paper.length * 120000;
  const question = paper[index];
  const availableSeconds = Math.max(0, Math.ceil((deadline - now) / 1000));
  const finished = submitted || availableSeconds === 0;

  useEffect(() => {
    if (finished) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [finished]);

  function navigate(next: number, clickedAt: number) {
    const time = Math.min(clickedAt, deadline);
    setSeconds({ ...seconds, [question.id]: (seconds[question.id] ?? 0) + (time - entered) / 1000 });
    setEntered(time);
    setIndex(next);
  }

  useEffect(() => {
    if (!finished) return;
    const at = Math.min(now, deadline);
    const outcomes = Object.fromEntries(paper.map((item) => [item.id, {
      correct: isCorrect(item, answers[item.id] ?? ""),
      at,
    }]));
    const score = paper.reduce((sum, item) =>
      sum + (!answers[item.id] ? 0 : outcomes[item.id].correct ? 4 : -1), 0);
    updateRecord(mockKey, String(start), { score, maximum: paper.length * 4, outcomes });
  }, [finished, paper, answers, deadline, now, start]);

  if (finished) {
    const results = paper.map((item) => {
      const answer = answers[item.id] ?? "";
      return { item, answer, points: !answer ? 0 : isCorrect(item, answer) ? 4 : -1 };
    });
    const score = results.reduce((sum, row) => sum + row.points, 0);
    const correct = results.filter(({ points }) => points === 4).length;
    const attempted = results.filter(({ answer }) => answer).length;
    return <section className={panel}>
      <h2 className="text-xl font-semibold">Mock results · {score}/{paper.length * 4}</h2>
      <p>{correct} correct · {attempted - correct} incorrect · {paper.length - attempted} skipped · {attempted ? Math.round(correct / attempted * 100) + "% accuracy" : "No attempts"}</p>
      {results.map(({ item, points }) => <details className="border-t border-border pt-3" key={item.id}>
        <summary className="cursor-pointer">{item.topic} · {points === 4 ? "Correct" : points === -1 ? "Incorrect" : "Skipped"} · {Math.round((seconds[item.id] ?? 0) + (!submitted && item.id === question.id ? (deadline - entered) / 1000 : 0))} s</summary>
        <p className="mt-2">{item.prompt}</p>
        <p>{item.solution}</p>
        {points !== 4 && <button className={button} onClick={() => updateRecord(notebookKey, item.id, { day: getLocalISTDateString(), reason: points === 0 ? "Skipped" : "Mock mistake" })}>Save for tomorrow</button>}
      </details>)}
      <button className={button} onClick={onExit}>Back to bank</button>
    </section>;
  }

  return <section className={panel}>
    <h2 className="text-xl font-semibold">Timed mini mock</h2>
    <p>Correct +4 · incorrect −1 · skipped 0</p>
    <p role="timer" className="font-mono">Time left {Math.floor(availableSeconds / 60)}:{String(availableSeconds % 60).padStart(2, "0")}</p>
    <nav aria-label="Question palette" className="flex flex-wrap gap-2">
      {paper.map((item, position) => <button className={button} aria-current={position === index ? "step" : undefined} key={item.id} onClick={() => navigate(position, Date.now())}>
        {position + 1}{flags.includes(item.id) ? " · flagged" : answers[item.id] ? " · answered" : ""}
      </button>)}
    </nav>
    <p className="font-semibold">{question.subject} · {question.topic}</p>
    <p>{question.prompt}</p>
    <AnswerInput question={question} answer={answers[question.id] ?? ""} change={(value) => {
      if (Date.now() < deadline) setAnswers({ ...answers, [question.id]: value });
    }} />
    <div className="flex flex-wrap gap-2">
      <button className={button} onClick={() => { if (Date.now() < deadline) setAnswers({ ...answers, [question.id]: "" }); }}>Clear answer</button>
      <button className={button} aria-pressed={flags.includes(question.id)} onClick={() => setFlags(flags.includes(question.id) ? flags.filter((id) => id !== question.id) : [...flags, question.id])}>Flag for review</button>
      <button className={button} onClick={() => { const time = Date.now(); navigate(index, time); setNow(time); setSubmitted(true); }}>Submit mock</button>
    </div>
  </section>;
}

function ProjectileLab() {
  const [angle, setAngle] = useState(45);
  const [speed, setSpeed] = useState(20);
  const radians = angle * Math.PI / 180;
  const gravity = 9.81;
  const range = speed ** 2 * Math.sin(2 * radians) / gravity;
  const height = (speed * Math.sin(radians)) ** 2 / (2 * gravity);
  const duration = 2 * speed * Math.sin(radians) / gravity;
  return <section className={panel}>
    <h2 className="text-xl font-semibold">Projectile lab</h2>
    <p className="text-muted-foreground">Launch and landing are at the same height. Air resistance is ignored.</p>
    <label className="grid gap-1">Launch angle · {angle}°
      <input type="range" min={5} max={85} value={angle} onChange={(event) => setAngle(Number(event.target.value))} />
    </label>
    <label className="grid gap-1">Launch speed · {speed} m/s
      <input type="range" min={5} max={50} value={speed} onChange={(event) => setSpeed(Number(event.target.value))} />
    </label>
    <output className="block">Range {range.toFixed(1)} m · peak height {height.toFixed(1)} m · flight time {duration.toFixed(2)} s</output>
  </section>;
}

function DerivativeLab() {
  const [x, setX] = useState(1);
  const y = x ** 2;
  const slope = 2 * x;
  return <section className={panel}>
    <h2 className="text-xl font-semibold">Derivative lab</h2>
    <p>Move along the curve y = x² to see how the tangent slope changes.</p>
    <label className="grid gap-1">x = {x}
      <input type="range" min={-3} max={3} step={0.1} value={x} onChange={(event) => setX(Number(event.target.value))} />
    </label>
    <output className="block">Point ({x}, {y.toFixed(2)}) · derivative {slope.toFixed(2)} · tangent y = {slope.toFixed(2)}x − {y.toFixed(2)}</output>
  </section>;
}

"use client";

import { useState } from "react";
import { MathRenderer } from "@/components/ui/math-renderer";

export function FormulaRecall({ latex }: { latex: string }) {
  return (
    <details className="min-w-0">
      <summary className="cursor-pointer text-sm text-accent">Recall the formula, then reveal</summary>
      <MathRenderer content={"$$" + latex + "$$"} className="min-w-0 [&>div]:my-0 [&>div]:justify-start [&>div]:border-0 [&>div]:bg-transparent [&>div]:px-0 [&>div]:py-1" />
    </details>
  );
}

export function PaperPacing() {
  const [elapsed, setElapsed] = useState(0);
  const checkpoints = [
    ["Section A", 35], ["Section B", 55], ["Section C", 95],
    ["Section D", 140], ["Section E", 165], ["Final review", 180],
  ] as const;
  const next = checkpoints.find(([, minute]) => minute >= elapsed);
  return (
    <details className="rounded-lg border border-border p-4 text-sm">
      <summary className="cursor-pointer font-medium">Mock exam pacing guide</summary>
      <p className="my-2">Suggested checkpoints for the 180-minute Mathematics paper. Use the last 15 minutes to check answers.</p>
      <ol className="my-2 space-y-1">
        {checkpoints.map(([label, minute]) => <li key={label}>{label} · finish by minute {minute}</li>)}
      </ol>
      <label className="flex flex-wrap items-center gap-2">
        Minutes elapsed
        <input type="number" min={0} max={180} value={elapsed} onChange={(event) => setElapsed(Math.min(180, Math.max(0, Number(event.target.value))))}
          className="w-24 rounded border border-border bg-background p-2" />
      </label>
      <p className="mt-2" aria-live="polite">{next && elapsed < 180 ? next[0] + " checkpoint in " + (next[1] - elapsed) + " minutes." : "Time is up."}</p>
      {elapsed > 0 && elapsed < 180 && <p>If you’re still on an earlier section, flag unfinished questions and move on.</p>}
    </details>
  );
}

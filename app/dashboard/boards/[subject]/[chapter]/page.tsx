import bank from "@/features/boards/data/mathematics-practice.json";
import { QuestionCards, type PracticeQuestion } from "@/features/boards/question-cards";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen } from "lucide-react";
import { MathRenderer } from "@/components/ui/math-renderer";
import { boardSubjects } from "@/features/boards/data/boards";

type ChapterParams = { params: Promise<{ subject: string; chapter: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return [{ subject: "mathematics", chapter: "timed-practice-paper" }, ...boardSubjects.flatMap((subject) => subject.chapters.map((chapter) => ({
    subject: subject.id,
    chapter: chapter.id,
  })))];
}

export async function generateMetadata({ params }: ChapterParams): Promise<Metadata> {
  const { subject, chapter } = await params;
  const entry = boardSubjects.find((item) => item.id === subject)?.chapters.find((item) => item.id === chapter);
  return { title: entry ? entry.title + " | Boards Practice" : "Boards Practice", robots: { index: false } };
}

export default async function BoardChapterPage({ params }: ChapterParams) {
  const { subject, chapter } = await params;
  const subjectEntry = boardSubjects.find((item) => item.id === subject);
  const entry = subjectEntry?.chapters.find((item) => item.id === chapter);
  const timedPaper = subject === "mathematics" && chapter === "timed-practice-paper";
  if (!subjectEntry || (!entry && !timedPaper)) notFound();
  const title = entry?.title ?? "Timed Mathematics practice paper";
  const groups: Record<string, string[]> = bank.groups;
  const records: Record<string, PracticeQuestion> = bank.records;
  const questions = subject === "mathematics" ? (groups[chapter] ?? []).map((id) => records[id]) : [];

  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-12">
      <Link href={"/dashboard/boards#" + subject} className="inline-flex items-center gap-2 text-sm text-accent hover:underline">
        <ArrowLeft size={16} aria-hidden /> All {subjectEntry.title} chapters
      </Link>

      <header>
        <p className="mb-2 text-sm font-medium text-accent">CBSE Class XII · {subjectEntry.title}</p>
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">{title}</h1>
      </header>

      <section aria-labelledby="practice-heading" className="space-y-3 rounded-xl border border-border bg-surface p-5">
        <h2 id="practice-heading" className="flex items-center gap-2 text-lg font-semibold">
          <BookOpen size={19} aria-hidden className="text-accent" /> Practice questions
        </h2>
        {timedPaper && <p className="text-sm text-muted-foreground">3 hours · 80 marks. Follow the internal choices printed in each question.</p>}
        {questions.length ? <QuestionCards questions={questions} /> : (
          <p className="text-sm text-muted-foreground">Practice questions for this chapter are pending import.</p>
        )}
      </section>

      {entry && <section aria-labelledby="formulas-heading">
        <h2 id="formulas-heading" className="mb-4 text-2xl font-semibold">Formulas and results</h2>
        <dl className="divide-y divide-border rounded-xl border border-border bg-surface">
          {entry.formulas.map(([label, latex, note]) => (
            <div className="min-w-0 px-4 py-4 sm:px-5" key={label}>
              <dt className="mb-2 font-medium">{label}</dt>
              <dd>
                <MathRenderer content={"$$" + latex + "$$"} className="min-w-0 [&>div]:my-0 [&>div]:justify-start [&>div]:border-0 [&>div]:bg-transparent [&>div]:px-0 [&>div]:py-1" />
                {note && <p className="mt-2 text-sm text-muted-foreground">{note}</p>}
              </dd>
            </div>
          ))}
        </dl>
      </section>}
    </div>
  );
}

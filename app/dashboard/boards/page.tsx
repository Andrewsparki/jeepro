import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, BookOpen, FlaskConical, Atom, Binary } from "lucide-react";
import { boardSubjects, mathematicsPracticePaper } from "@/features/boards/data/boards";

export const metadata: Metadata = { title: "CBSE Boards Practice | JEE Pro", robots: { index: false } };

const subjectIcons = { physics: Atom, chemistry: FlaskConical, mathematics: Binary };

export default function BoardsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-12">
      <header className="rounded-2xl border border-border bg-surface p-6 md:p-9">
        <p className="mb-2 text-sm font-medium text-accent">CBSE Class XII · 2026–27</p>
        <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">Boards Practice</h1>
        <p className="mt-3 max-w-2xl text-base text-muted-foreground">
          Revise chapter formulas, then work through available question banks by mark value.
        </p>
        <Link href="/dashboard/boards/study-tools" className="mt-4 inline-block rounded-lg border border-border px-4 py-2 hover:border-accent">Open study tools</Link>
        <Link href="/dashboard/boards/diagnostic" className="ml-2 mt-4 inline-block rounded-lg border border-border px-4 py-2 hover:border-accent">Try Mathematics diagnostic</Link>
      </header>

      <nav aria-label="Board subjects" className="flex flex-wrap gap-2">
        {boardSubjects.map(({ id, title }) => (
          <a key={id} href={"#" + id} className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground hover:border-accent">
            {title}
          </a>
        ))}
      </nav>

      {boardSubjects.map((subject) => {
        const Icon = subjectIcons[subject.id];
        const bankCount = subject.chapters.filter((chapter) => chapter.questions).length;
        return (
          <section key={subject.id} id={subject.id} aria-labelledby={subject.id + "-heading"} className="scroll-mt-28 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id={subject.id + "-heading"} className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
                  <Icon size={21} aria-hidden className="text-accent" />
                  {subject.title}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {subject.chapters.length} chapter formula sheets{bankCount > 0 && " · " + bankCount + " chapters with practice questions"}
                </p>
              </div>
              <a href={subject.syllabus} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-sm text-accent hover:underline">
                Official syllabus <ArrowUpRight size={14} aria-hidden />
              </a>
            </div>

            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {subject.chapters.map((chapter) => (
                <li key={chapter.id}>
                  <Link href={"/dashboard/boards/" + subject.id + "/" + chapter.id} prefetch={false}
                    className="block h-full rounded-xl border border-border bg-surface p-4 outline-none transition-colors hover:border-accent focus-visible:ring-2 focus-visible:ring-ring">
                    <span className="block font-medium text-foreground">{chapter.title}</span>
                    <span className="mt-2 block text-sm text-muted-foreground">
                      {chapter.formulas.length} formula references{chapter.questions && " · Practice questions"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>

            {subject.id === "mathematics" && mathematicsPracticePaper && (
              <Link href="/dashboard/boards/mathematics/timed-practice-paper"
                className="flex w-fit items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:border-accent">
                <BookOpen size={17} aria-hidden />
                Timed Mathematics paper · 3 hours · 80 marks
              </Link>
            )}
          </section>
        );
      })}
    </div>
  );
}

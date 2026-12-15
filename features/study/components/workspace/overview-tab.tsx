"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CreateEventDialog } from "@/features/planner/components/create-event-dialog";
import type { Chapter, Subject } from "@/features/syllabus/services/syllabus";
import { TopicsList } from "@/features/study/components/topics-list";

interface OverviewTabProps {
  chapter: Chapter;
  subject: Subject;
}

export function OverviewTab({ chapter, subject }: OverviewTabProps) {
  const [isEventDialogOpen, setIsEventDialogOpen] = useState(false);
  const chapterIndex = subject.chapters.findIndex(({ id }) => id === chapter.id);
  const previous = subject.chapters[chapterIndex - 1];
  const next = chapterIndex >= 0 ? subject.chapters[chapterIndex + 1] : undefined;

  return (
    <div className="mx-auto max-w-3xl space-y-8 pb-8">
      {chapter.description && <p className="text-base leading-relaxed text-muted-foreground">{chapter.description}</p>}

      <TopicsList topics={chapter.topics} />

      {Boolean(chapter.learningObjectives?.length || chapter.prerequisites?.length) && (
        <details className="rounded-xl border border-border px-4 py-3 text-sm">
          <summary className="cursor-pointer font-medium">Learning objectives and prerequisites</summary>
          {Boolean(chapter.learningObjectives?.length) && (
            <div className="mt-3">
              <h3 className="font-medium">Learning objectives</h3>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">
                {chapter.learningObjectives?.map((objective) => <li key={objective}>{objective}</li>)}
              </ul>
            </div>
          )}
          {Boolean(chapter.prerequisites?.length) && (
            <div className="mt-3">
              <h3 className="font-medium">Prerequisites</h3>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">
                {chapter.prerequisites?.map((requirement) => <li key={requirement}>{requirement}</li>)}
              </ul>
            </div>
          )}
        </details>
      )}

      <Button type="button" variant="outline" onClick={() => setIsEventDialogOpen(true)}>
        <CalendarPlus aria-hidden /> Schedule revision
      </Button>

      {(previous || next) && (
        <nav aria-label="Adjacent chapters" className="grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
          {previous && (
            <Link href={`/dashboard/study/${subject.slug}/${previous.slug}`} className="block min-w-0 text-sm font-medium hover:underline">
              <span className="mb-1 block text-muted-foreground">Previous chapter</span>
              {previous.title}
            </Link>
          )}
          {next && (
            <Link href={`/dashboard/study/${subject.slug}/${next.slug}`} className="block min-w-0 text-sm font-medium hover:underline sm:col-start-2 sm:text-right">
              <span className="mb-1 block text-muted-foreground">Next chapter</span>
              {next.title}
            </Link>
          )}
        </nav>
      )}

      <CreateEventDialog
        isOpen={isEventDialogOpen}
        onClose={() => setIsEventDialogOpen(false)}
        defaultChapterId={chapter.id}
        defaultSubjectId={subject.id}
      />
    </div>
  );
}

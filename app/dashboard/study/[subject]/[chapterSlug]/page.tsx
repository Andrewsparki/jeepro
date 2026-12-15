"use client";

import { use, useEffect, useState } from "react";
import { notFound } from "next/navigation";
import { Chapter, Subject, getSubjectBySlug } from "@/features/syllabus/services/syllabus";
import { StudyWorkspace } from "@/features/study/components/workspace/study-workspace";
import { Skeleton } from "@/components/ui/skeleton";
interface StudyWorkspacePageProps {
  params: Promise<{
    subject: string;
    chapterSlug: string;
  }>;
}

import { FixedPortal } from "@/components/ui/fixed-portal";

function StudyWorkspaceSkeleton() {
  return (
    <FixedPortal>
      <div aria-busy="true" aria-label="Loading chapter" className="fixed inset-0 z-50 overflow-hidden bg-background">
        <div className="border-b border-border bg-card">
          <div className="mx-auto flex h-12 max-w-6xl items-center justify-between px-3 sm:px-6">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-7 w-28" />
          </div>
        </div>
        <div className="mx-auto max-w-6xl space-y-5 px-3 py-5 sm:px-6">
          <Skeleton className="h-8 w-3/4 max-w-md" />
          <Skeleton className="h-4 w-1/2 max-w-xs" />
          <Skeleton className="h-9 w-full max-w-lg" />
          <Skeleton className="h-44 w-full rounded-xl" />
          <Skeleton className="h-36 w-full rounded-xl" />
        </div>
      </div>
    </FixedPortal>
  );
}

import { useStudySession } from "@/features/study/context/study-session-context";

export default function StudyWorkspacePage({ params }: StudyWorkspacePageProps) {
  const resolvedParams = use(params);
  const { subject: subjectSlug, chapterSlug } = resolvedParams;

  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [subject, setSubject] = useState<Subject | null>(null);
  const [loading, setLoading] = useState(true);
  const { refreshKey } = useStudySession();

  useEffect(() => {
    let isMounted = true;
    console.log("[Workspace] 1. Page mounted. Starting data loading for:", { subjectSlug, chapterSlug });
    async function load() {
      try {
        console.log("[Workspace] 2. Fetching subject:", subjectSlug);
        const s = await getSubjectBySlug(subjectSlug);
        console.log("[Workspace] 3. Subject returned:", s?.name, s?.slug, "Total chapters:", s?.chapters.length);
        if (!isMounted) return;

        let c: Chapter | null = null;
        if (s) {
          const rawSlug = decodeURIComponent(chapterSlug).toLowerCase();
          const cleanSlug = rawSlug.replace(/[^a-z0-9]/g, '-');
          c = s.chapters.find(ch => {
            const chSlug = ch.slug.toLowerCase();
            const chId = ch.id.toLowerCase();
            const chClean = chSlug.replace(/[^a-z0-9]/g, '-');
            const chIdClean = chId.replace(/[^a-z0-9]/g, '-');
            return chSlug === rawSlug ||
                   chId === rawSlug ||
                   chClean === cleanSlug ||
                   chIdClean === cleanSlug ||
                   chIdClean === `${s.slug}-${cleanSlug}` ||
                   chSlug.includes(cleanSlug) ||
                   cleanSlug.includes(chSlug);
          }) ?? null;
        }

        console.log("[Workspace] 4. Chapter matched:", c ? { id: c.id, slug: c.slug, title: c.title, topicsCount: c.topics?.length } : null);
        setSubject(s);
        setChapter(c);
      } catch (err) {
        console.error("[Workspace] 4. ERROR loading workspace data:", err);
      } finally {
        if (isMounted) {
          console.log("[Workspace] 5. Data loading completed. Setting loading = false");
          setLoading(false);
        }
      }
    }
    load();
    return () => { isMounted = false; };
  }, [subjectSlug, chapterSlug, refreshKey]);

  console.log("[Workspace] Render cycle:", { loading, hasSubject: !!subject, hasChapter: !!chapter });

  if (!loading && (!subject || !chapter)) {
    console.warn("[Workspace] NOT FOUND branch hit:", { loading, subject: subject?.slug, chapter: chapter?.slug });
    return notFound();
  }

  if (loading || !chapter || !subject) {
    console.log("[Workspace] Rendering StudyWorkspaceSkeleton");
    return <StudyWorkspaceSkeleton />;
  }

  console.log("[Workspace] Rendering StudyWorkspace with real data");
  return <StudyWorkspace subject={subject} chapter={chapter} />;
}

"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, List, PanelRight } from "lucide-react";
import type { Subject, Chapter } from "@/features/syllabus/services/syllabus";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { WorkspaceSidebar } from "./workspace-sidebar";
import { WorkspaceContent } from "./workspace-content";
import { WorkspaceTools } from "./workspace-tools";
import { FixedPortal } from "@/components/ui/fixed-portal";

interface StudyWorkspaceProps {
  subject: Subject;
  chapter: Chapter;
}

export function StudyWorkspace({ subject, chapter }: StudyWorkspaceProps) {
  const [drawer, setDrawer] = useState<"chapters" | "tools">("chapters");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const opener = useRef<HTMLButtonElement | null>(null);

  function openDrawer(panel: "chapters" | "tools", trigger: HTMLButtonElement) {
    opener.current = trigger;
    setDrawer(panel);
    setDrawerOpen(true);
  }

  return (
    <FixedPortal>
      <div className="fixed inset-0 z-50 flex min-w-0 flex-col overflow-hidden bg-background" data-lenis-prevent>
        <header className="shrink-0 border-b border-border bg-card">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3 py-1 sm:px-6">
            <Link href={`/dashboard/syllabus?subject=${encodeURIComponent(subject.slug)}`} className="inline-flex min-h-10 items-center gap-1 rounded-md text-sm font-medium text-accent hover:underline">
              <ChevronLeft aria-hidden className="size-4" /> {subject.name} syllabus
            </Link>
            <div className="flex items-center gap-1">
              <Button type="button" variant="ghost" onClick={(event) => openDrawer("chapters", event.currentTarget)} aria-haspopup="dialog"><List aria-hidden /> Chapters</Button>
              <Button type="button" variant="ghost" onClick={(event) => openDrawer("tools", event.currentTarget)} aria-haspopup="dialog"><PanelRight aria-hidden /> Tools</Button>
            </div>
          </div>
        </header>
        <WorkspaceContent key={chapter.id} chapter={chapter} subject={subject} />

        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetContent side={drawer === "chapters" ? "left" : "right"} onCloseAutoFocus={(event) => {
            event.preventDefault();
            opener.current?.focus();
          }} className="z-[60] w-full max-w-[26rem] gap-0 overflow-hidden border-border bg-background sm:max-w-[26rem]">
            <SheetHeader className="shrink-0 border-b border-border p-4 pr-12">
              <SheetTitle>{drawer === "chapters" ? subject.name + " chapters" : "Workspace tools"}</SheetTitle>
              <SheetDescription className="sr-only">{drawer === "chapters" ? "Go to another chapter." : "Open the study timer, notes, bookmarks, or other tools."}</SheetDescription>
            </SheetHeader>
            {drawer === "chapters" ? <WorkspaceSidebar subject={subject} activeChapterSlug={chapter.slug} onNavigate={() => setDrawerOpen(false)} /> : <WorkspaceTools chapter={chapter} subject={subject} />}
          </SheetContent>
        </Sheet>
      </div>
    </FixedPortal>
  );
}

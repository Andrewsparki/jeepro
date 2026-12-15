"use client";

import { getSessionActivityLabel } from "@/features/study-engine/models/session-label";
import { useState } from "react";
import { StudySession } from "@/features/study/services/progress";
import { calculateSessionXP, ActivityType } from "@/features/progress/config/xp-config";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { 
  Library, 
  ChevronDown, 
  Trophy, 
  CheckCircle2, 
  Activity,
  CalendarDays,
  BookOpen
} from "lucide-react";
import { cn } from "@/lib/utils";
import { 
  Sheet, 
  SheetContent, 
  SheetHeader, 
  SheetTitle, 
  SheetDescription 
} from "@/components/ui/sheet";

import { Checkbox } from "@/components/ui/checkbox";
import { ContextMenuTarget } from "@/features/context-menu";

interface SessionCardProps {
  session: StudySession;
  subjectName: string;
  chapterTitle: string;
  isSelected: boolean;
  onSelect: (id: string, selected: boolean) => void;
}

export function SessionCard({
  session,
  subjectName,
  chapterTitle,
  isSelected,
  onSelect
}: SessionCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  
  const date = new Date(session.started_at);
  const durationMins = Math.floor(session.duration_seconds / 60);
  const durationSecs = session.duration_seconds % 60;
  
  const activityType = getSessionActivityLabel(session);
  const xpEarned = typeof session.xp_earned === 'number' 
    ? session.xp_earned 
    : calculateSessionXP(session.duration_seconds, session.activity_type as ActivityType | undefined);
  const completionPercent = session.completion_percentage ?? null;

  return (
    <ContextMenuTarget
      type="history-session"
      id={session.id}
      title={chapterTitle}
      data={{
        session,
        chapterTitle,
        subjectName,
        durationText: `${durationMins}m ${durationSecs}s`,
        dateText: format(date, "MMM d, yyyy"),
        onViewDetails: () => setIsExpanded(true),
        onStartAgain: () => setIsExpanded(true),
      }}
    >
      <motion.div 
        layout
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className={cn(
          "app-panel relative transition-colors duration-300 overflow-hidden group",
          isSelected ? "border-accent/50 bg-accent/5 shadow-[0_0_15px_rgba(var(--accent-rgb),0.1)]" : "border-border/50 bg-card hover:border-accent/30"
        )}
      >
      <div 
        className="p-5 flex flex-col sm:flex-row sm:items-center justify-between cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-4">
          <div onClick={(e) => e.stopPropagation()}>
            <Checkbox 
              checked={isSelected}
              onCheckedChange={(checked) => onSelect(session.id, checked)}
              variant="circle"
            />
          </div>
          
          <div className="w-10 h-10 rounded-full bg-accent/10 text-accent flex items-center justify-center shrink-0 mt-0 sm:mt-0">
            <Library className="w-5 h-5" />
          </div>
          
          <div>
            <motion.h4 layout="position" className="font-semibold text-foreground group-hover:text-accent transition-colors">
              {chapterTitle}
            </motion.h4>
            <motion.p layout="position" className="text-sm text-muted-foreground mt-0.5 flex items-center gap-2">
              <span className="inline-flex items-center gap-1"><BookOpen className="w-3 h-3" /> {session.chapter_id ? subjectName : "No chapter linked"}</span>
              <span>•</span>
              <span className="inline-flex items-center gap-1"><CalendarDays className="w-3 h-3" /> {format(date, "MMM d, yyyy")}</span>
            </motion.p>
          </div>
        </div>
        
        <div className="flex items-center gap-6 mt-4 sm:mt-0 pt-4 sm:pt-0 border-t sm:border-0 border-border/50">
          <div className="flex flex-col items-end">
            <span className="text-sm font-medium">{format(date, "h:mm a")}</span>
            <span className="text-xs text-muted-foreground">Time</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-sm font-medium">{durationMins}m {durationSecs}s</span>
            <span className="text-xs text-muted-foreground">Duration</span>
          </div>
          <motion.div 
            animate={{ rotate: isExpanded ? 180 : 0 }}
            className="w-8 h-8 rounded-full flex items-center justify-center bg-muted/30 text-muted-foreground hidden sm:flex"
          >
            <ChevronDown className="w-4 h-4" />
          </motion.div>
        </div>
      </div>

      <SessionDetailsSheet
        isOpen={isExpanded}
        onClose={() => setIsExpanded(false)}
        session={session}
        chapterTitle={chapterTitle}
        subjectName={subjectName}
        date={date}
        durationMins={durationMins}
        durationSecs={durationSecs}
        xpEarned={xpEarned}
        activityType={activityType}
        completionPercent={completionPercent}
      />
    </motion.div>
  </ContextMenuTarget>
  );
}

interface SessionDetailsSheetProps {
  isOpen: boolean;
  onClose: () => void;
  session: StudySession;
  chapterTitle: string;
  subjectName: string;
  date: Date;
  durationMins: number;
  durationSecs: number;
  xpEarned: number;
  activityType: string;
  completionPercent: number | null;
}

function SessionDetailsSheet({
  isOpen,
  onClose,
  session,
  chapterTitle,
  subjectName,
  date,
  durationMins,
  durationSecs,
  xpEarned,
  activityType,
  completionPercent,
}: SessionDetailsSheetProps) {
  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full max-w-[540px] gap-0 border-l border-border bg-background p-0 will-change-auto sm:max-w-[540px]">
        <div className="flex flex-col h-full relative overflow-hidden">
          <div className="border-b border-border px-4 py-5 pr-12 sm:px-6">
            <SheetHeader>
              <SheetTitle className="text-2xl font-bold tracking-tight">Session Details</SheetTitle>
              <SheetDescription>
                Review your performance and timeline for this study block.
              </SheetDescription>
            </SheetHeader>
          </div>

          <div data-lenis-prevent="true" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-6 sm:px-6">
            <div className="space-y-6">
              <div className="flex items-start gap-3">
                <div className="grid size-11 shrink-0 place-items-center rounded-xl border border-accent/20 bg-accent/10 text-accent">
                  <Library aria-hidden className="size-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="app-section-title break-words">{chapterTitle}</h3>
                  <p className="app-copy mt-1 flex items-center gap-2"><BookOpen aria-hidden className="size-4" /> {subjectName}</p>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-3">
                <div className="app-panel min-w-0 space-y-2 p-3 sm:p-4">
                  <dt className="app-caption flex items-center gap-2"><Trophy aria-hidden className="size-4 text-accent" /> XP earned</dt>
                  <dd className="app-section-title tabular-nums">+{xpEarned}</dd>
                </div>
                <div className="app-panel min-w-0 space-y-2 p-3 sm:p-4">
                  <dt className="app-caption flex items-center gap-2"><Activity aria-hidden className="size-4 text-accent" /> Activity type</dt>
                  <dd className="app-section-title break-words">{activityType}</dd>
                </div>
              </dl>

              {completionPercent !== null && (
                <div className="app-panel space-y-3 p-4">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2"><CheckCircle2 aria-hidden className="size-4 text-success" /> Completion</span>
                    <span className="tabular-nums">{completionPercent}%</span>
                  </div>
                  <progress aria-label="Completion" max={100} value={completionPercent} className="dashboard-mastery block h-1.5 w-full appearance-none overflow-hidden rounded-full" />
                </div>
              )}

              {/* Session Timeline Track */}
              <div className="relative pl-6 border-l-2 border-border/60 ml-3 space-y-6 pt-2">
                <div className="relative">
                  <div className="absolute -left-[31px] top-1 w-2.5 h-2.5 rounded-full bg-accent ring-4 ring-background" />
                  <p className="text-sm font-medium text-foreground">Started Session</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{format(date, "h:mm a · MMM d, yyyy")}</p>
                </div>
                
                <div className="relative">
                  <div className="absolute -left-[31px] top-1 w-2.5 h-2.5 rounded-full bg-muted-foreground ring-4 ring-background" />
                  <p className="text-sm font-medium text-foreground">Ended Session</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{format(new Date(session.ended_at), "h:mm a · MMM d, yyyy")}</p>
                  <div className="mt-2 text-xs font-medium px-2 py-1 bg-muted inline-block rounded-md text-muted-foreground">
                    Duration: {durationMins}m {durationSecs}s
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

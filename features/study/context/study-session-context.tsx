"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode, useRef } from "react";
import { ActivityType } from "@/features/progress/config/xp-config";
import { SessionService, StudySessionSaveError } from "@/features/study-engine/services/session.service";
import { useAuth } from "@/features/auth/components/auth-provider";
import { toast } from "sonner";
import { useSettings } from "@/providers/settings-provider";
import { useFocusStore } from "@/features/focus/store/focus-store";
import { trackEvent } from "@/features/analytics/services/telemetry.service";



interface StudySessionContextType {
  isActive: boolean;
  startTime: number | null;
  subjectId?: string;
  chapterId?: string;
  topicId?: string;
  activityType?: ActivityType;
  refreshKey: number;
  triggerRefresh: () => void;
  startSession: (subjectId?: string, chapterId?: string, topicId?: string, activityType?: ActivityType) => void;
  endSession: (completionPercentage?: number) => Promise<void>;
}

const StudySessionContext = createContext<StudySessionContextType | undefined>(undefined);

interface ActiveSession {
  startTime: number;
  subjectId?: string;
  chapterId?: string;
  topicId?: string;
  activityType?: ActivityType;
  owner: string;
}

export function StudySessionProvider({ children }: { children: ReactNode }) {
  const { playSound } = useSettings();
  const { user } = useAuth();
  const userId = user?.id;
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!userId) return;
    const sync = () => { void SessionService.syncOfflineSessions(); };
    sync();
    const onVisible = () => { if (document.visibilityState === "visible") sync(); };
    window.addEventListener("online", sync);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("online", sync);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [userId]);

  const triggerRefresh = useCallback(() => setRefreshKey(prev => prev + 1), []);

  const startSession = useCallback((subjectId?: string, chapterId?: string, topicId?: string, activityType?: ActivityType) => {
    if (!userId) return;
    const focus = useFocusStore.getState();
    if (focus.isActive) focus.togglePlayPause();

    // If an existing session is already running, cleanly finalize it before starting a new one
    if (session?.owner === userId) {
      const endTime = Date.now();
      const prevDuration = Math.floor((endTime - session.startTime) / 1000);
      if (prevDuration >= 60) {
        void SessionService.endSession({
          durationSeconds: prevDuration,
          startedAt: new Date(session.startTime).toISOString(),
          endedAt: new Date(endTime).toISOString(),
          subjectId: session.subjectId,
          chapterId: session.chapterId,
          sectionId: session.topicId,
          activityType: session.activityType,
          completionPercentage: 0,
        }, session.owner).then(() => triggerRefresh()).catch(() => {});
      }
    }

    playSound("pop-up");
    setSession({
      startTime: Date.now(),
      owner: userId,
      subjectId,
      chapterId,
      topicId,
      activityType,
    });

    SessionService.syncResumeState({
      subjectId,
      chapterId,
      sectionId: topicId,
      activityType,
      studyTimerSeconds: 0,
    });

    void trackEvent("study_start", "/study", {
      feature: "Study Workspace",
      metadata: {
        subjectId,
        chapterId,
        topicId,
        activityType,
      },
    });
  }, [session, playSound, triggerRefresh, userId]);

  const isSavingRef = useRef(false);

  const endSession = useCallback(async (completionPercentage: number = 0) => {
    if (!session || session.owner !== userId || isSavingRef.current) return;

    playSound("pop-down");
    isSavingRef.current = true;
    const currentSession = session;
    setSession(null);

    try {
      const endTime = Date.now();
      const duration = Math.floor((endTime - currentSession.startTime) / 1000);

      // Enforce 60-second minimum duration for persistence and rewards
      if (duration >= 60) {
        try {
          await SessionService.endSession({
            durationSeconds: duration,
            startedAt: new Date(currentSession.startTime).toISOString(),
            endedAt: new Date(endTime).toISOString(),
            subjectId: currentSession.subjectId,
            chapterId: currentSession.chapterId,
            sectionId: currentSession.topicId,
            activityType: currentSession.activityType,
            completionPercentage,
          }, currentSession.owner);
          toast.success("Study session saved successfully!");
        } catch (error) {
          if (error instanceof StudySessionSaveError && error.queued) {
            toast.warning("Session saved on this device", {
              description: "History and XP update after it syncs. Retry from Settings → Privacy & Data.",
            });
          } else {
            toast.error("Couldn’t save the study session.");
          }
        }

        void trackEvent("study_complete", "/study", {
          feature: "Study Workspace",
          durationSeconds: duration,
          metadata: {
            completionPercentage,
            subjectId: currentSession.subjectId,
            chapterId: currentSession.chapterId,
            activityType: currentSession.activityType,
          },
        });

        triggerRefresh();
      } else {
        toast.info("Session ended (< 1 min, not recorded)");
      }
    } finally {
      isSavingRef.current = false;
    }
  }, [session, triggerRefresh, playSound, userId]);

  const activeSession = session?.owner === userId ? session : null;
  const contextValue = React.useMemo(() => ({
    isActive: Boolean(activeSession),
    startTime: activeSession?.startTime ?? null,
    subjectId: activeSession?.subjectId,
    chapterId: activeSession?.chapterId,
    topicId: activeSession?.topicId,
    activityType: activeSession?.activityType,
    refreshKey,
    triggerRefresh,
    startSession,
    endSession,
  }), [activeSession, refreshKey, triggerRefresh, startSession, endSession]);

  return (
    <StudySessionContext.Provider value={contextValue}>
      {children}
    </StudySessionContext.Provider>
  );
}

export function useStudySession() {
  const context = useContext(StudySessionContext);
  if (context === undefined) {
    throw new Error("useStudySession must be used within a StudySessionProvider");
  }
  return context;
}

export function useStudyTimer() {
  const { isActive, startTime } = useStudySession();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!isActive || !startTime) return;
    
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(Date.now());
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    
    return () => clearInterval(interval);
  }, [isActive, startTime]);

  if (!isActive || !startTime) return 0;
  return Math.floor((now - startTime) / 1000);
}

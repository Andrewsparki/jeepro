import { createClient } from "@/lib/supabase/client";
import { StudySession, ResumeState, ActivityType } from "../models/study-session";
import { calculateSessionXP } from "@/features/progress/config/xp-config";
import { getChapterUuid, getTopicUuid, getSubjectUuid } from "@/features/syllabus/services/mapping.service";
import { getTodayMissions } from "@/features/daily-missions/services/missions.service";
import { NotificationService } from "@/features/notifications/services/notification.service";

export class SessionService {
  private static OFFLINE_QUEUE_KEY = "jee_pro_pending_sessions";
  private static isSyncingOfflineSessions = false;

  /**
   * Initializes a new study session.
   */
  static async startSession(
    activityType: ActivityType,
    subjectId?: string,
    chapterId?: string
  ): Promise<Partial<StudySession>> {
    console.info('[SessionService] Starting session', { activityType, subjectId, chapterId });
    return {
      activityType,
      subjectId,
      chapterId,
      startTime: new Date()
    };
  }

  /**
   * Completes an active study session transactionally via Supabase RPC.
   * Includes offline fallback queueing.
   */
  static async endSession(sessionData: {
    durationSeconds: number;
    startedAt: string;
    endedAt: string;
    subjectId?: string;
    chapterId?: string;
    sectionId?: string;
    activityType?: ActivityType;
    completionPercentage?: number;
  }, expectedUserId?: string): Promise<void> {
    const xpEarned = calculateSessionXP(sessionData.durationSeconds, sessionData.activityType);

    console.info('[SessionService] Attempting to end session transactionally', {
      duration: sessionData.durationSeconds,
      xpEarned,
      activityType: sessionData.activityType
    });

    // Guard against corrupted session data (e.g. NaN or non-number duration)
    if (typeof sessionData.durationSeconds !== 'number' || !Number.isFinite(sessionData.durationSeconds) || sessionData.durationSeconds < 0) {
      console.error('[SessionService] Refusing to submit invalid session duration:', sessionData.durationSeconds);
      throw new Error(`Invalid durationSeconds: ${sessionData.durationSeconds}`);
    }

    // Enforce 60s minimum duration to prevent 0-second XP exploits and junk records
    if (sessionData.durationSeconds < 60) {
      console.info('[SessionService] Session duration under 60 seconds; ignoring short session.');
      return;
    }

    let sessionOwner = expectedUserId;
    try {
      const supabase = createClient();
      if (!sessionOwner) {
        const { data: { session } } = await supabase.auth.getSession();
        sessionOwner = session?.user.id;
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user || (sessionOwner && sessionOwner !== user.id)) {
        throw new Error("Sign in to the session owner’s account to save this study session.");
      }
      sessionOwner = user.id;

      const isUuid = (str?: string | null): boolean =>
        Boolean(str && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str));

      const rawChapterUuid = await getChapterUuid(sessionData.chapterId);
      const rawTopicUuid = await getTopicUuid(sessionData.sectionId);
      const validChapterId = isUuid(rawChapterUuid) ? rawChapterUuid : null;
      const validTopicId = isUuid(rawTopicUuid) ? rawTopicUuid : null;

      const sessionRecord = {
        user_id: user.id,
        duration_seconds: Math.floor(sessionData.durationSeconds),
        started_at: sessionData.startedAt,
        ended_at: sessionData.endedAt,
        chapter_id: validChapterId,
        topic_id: validTopicId,
        xp_earned: xpEarned,
        activity_type: sessionData.activityType || "deep_work",
      };

      const { error: rpcError } = await supabase.rpc("end_study_session_transaction", {
        p_user_id: sessionRecord.user_id,
        p_duration_seconds: sessionRecord.duration_seconds,
        p_started_at: sessionRecord.started_at,
        p_ended_at: sessionRecord.ended_at,
        p_chapter_id: sessionRecord.chapter_id,
        p_topic_id: sessionRecord.topic_id,
        p_xp_earned: sessionRecord.xp_earned,
        p_activity_type: sessionRecord.activity_type,
      });

      if (rpcError) {
        if (rpcError.code !== "PGRST202" && rpcError.code !== "42883") throw rpcError;
        const { data: existing, error: lookupError } = await supabase.from("study_sessions")
          .select("id").eq("user_id", user.id).eq("started_at", sessionRecord.started_at)
          .eq("duration_seconds", sessionRecord.duration_seconds).limit(1).maybeSingle();
        if (lookupError) throw lookupError;
        if (!existing) {
          const { error: insertError } = await supabase.from("study_sessions").insert(sessionRecord);
          if (insertError) throw insertError;
        }
      }

      try {
        await getTodayMissions(undefined, user.id);
        const durationMins = Math.floor(sessionData.durationSeconds / 60);

        // Notify user of completed study session if >= 5 minutes
        if (durationMins >= 5) {
          await NotificationService.createNotification({
            userId: user.id,
            type: "success",
            title: "Study Session Completed",
            message: `Completed a ${durationMins}-minute study session and earned ${xpEarned} XP!`,
            metadata: { durationSeconds: sessionData.durationSeconds, xpEarned },
          });
        }
      } catch (missionErr) {
        console.error('[SessionService] Mission progress update failed (non-critical):', missionErr);
      }

      // Hook into Achievements evaluation and notify clients of session completion
      if (typeof window !== "undefined") {
        import("@/features/study/services/progress").then(({ invalidateDashboardMetricsCache }) => {
          invalidateDashboardMetricsCache(user.id);
        }).catch(() => {});

        window.dispatchEvent(
          new CustomEvent("jee-pro:study-session-completed", {
            detail: { userId: user.id, durationSeconds: sessionData.durationSeconds, xpEarned },
          })
        );
      }

      import("@/features/achievements/services/achievements.service")
        .then(({ AchievementsService }) => AchievementsService.evaluateAchievements(user.id))
        .catch((achErr) => console.error('[SessionService] Error evaluating achievements:', achErr));

    } catch (error: unknown) {
      const errorMsg = error instanceof Error ? error.message : (error as { details?: string })?.details || String(error);
      console.error('[SessionService] Backend sync failed:', errorMsg);
      if (sessionOwner) this.queueSessionForSync(sessionOwner, sessionData);
      throw error; // Re-throw so caller can toast error
    }
  }

  private static queueSessionForSync(userId: string, session: Parameters<typeof SessionService.endSession>[0]) {
    const key = `${this.OFFLINE_QUEUE_KEY}:${userId}`;
    try {
      const queue = this.readSessionQueue(key);
      const alreadyQueued = queue.some((item) => this.sameSession(item, session));
      if (!alreadyQueued) localStorage.setItem(key, JSON.stringify([...queue, session]));
    } catch (error) {
      console.error("[SessionService] Could not save the pending session locally", error);
    }
  }

  private static readSessionQueue(key: string): Array<Parameters<typeof SessionService.endSession>[0]> {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter((item) =>
      item && Number.isFinite(item.durationSeconds) && item.durationSeconds >= 60 &&
      typeof item.startedAt === "string" && typeof item.endedAt === "string",
    );
  }

  private static sameSession(
    first: Parameters<typeof SessionService.endSession>[0],
    second: Parameters<typeof SessionService.endSession>[0],
  ) {
    return first.startedAt === second.startedAt && first.durationSeconds === second.durationSeconds;
  }

  static async syncOfflineSessions(): Promise<boolean> {
    if (this.isSyncingOfflineSessions) return false;
    this.isSyncingOfflineSessions = true;

    try {
      const { data: { user } } = await createClient().auth.getUser();
      if (!user) return false;

      const key = `${this.OFFLINE_QUEUE_KEY}:${user.id}`;
      for (const session of this.readSessionQueue(key)) {
        await this.endSession(session, user.id);
        const remaining = this.readSessionQueue(key).filter((item) => !this.sameSession(item, session));
        if (remaining.length === 0) {
          localStorage.removeItem(key);
        } else {
          localStorage.setItem(key, JSON.stringify(remaining));
        }
      }
      return true;
    } catch (error) {
      console.error("[SessionService] Pending sessions could not be synchronized", error);
      return false;
    } finally {
      this.isSyncingOfflineSessions = false;
    }
  }

  /**
   * Persists the user's current view state for cross-device resumption.
   */
  static async syncResumeState(state: Partial<ResumeState>): Promise<void> {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const isUuid = (str?: string | null) => 
      Boolean(str && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str));

    const subjectUuid = await getSubjectUuid(state.subjectId);
    const chapterUuid = await getChapterUuid(state.chapterId);
    const topicUuid = await getTopicUuid(state.sectionId);

    const { error } = await supabase
      .from("user_resume_state")
      .upsert({
        user_id: user.id,
        subject_id: subjectUuid || null,
        chapter_id: chapterUuid || null,
        section_id: topicUuid || null,
        activity_type: state.activityType || null,
        current_tab: state.currentTab || null,
        scroll_position: state.scrollPosition || 0,
        study_timer_seconds: state.studyTimerSeconds || 0,
        planner_event_id: isUuid(state.plannerEventId) ? state.plannerEventId : null,
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id' });

    if (error) {
      console.error("[SessionService] Error syncing resume state:", error.message || error.details || error.code || error);
    }
  }

  /**
   * Fetches the user's last known state to restore the workspace.
   */
  static async getResumeState(): Promise<ResumeState | null> {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from("user_resume_state")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error("[SessionService] Error fetching resume state:", error);
      return null;
    }

    if (!data) return null;

    return {
      userId: data.user_id,
      subjectId: data.subject_id,
      chapterId: data.chapter_id,
      sectionId: data.section_id,
      activityType: data.activity_type,
      currentTab: data.current_tab,
      scrollPosition: data.scroll_position,
      studyTimerSeconds: data.study_timer_seconds,
      plannerEventId: data.planner_event_id,
      updatedAt: data.updated_at
    };
  }
}

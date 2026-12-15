import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { getChapterUuidSync, getSubjectUuidSync, getTopicUuid } from "@/features/syllabus/services/mapping.service";
import { NotificationService } from "@/features/notifications/services/notification.service";
import { getISTDayBounds, getLocalISTDateString, calculateStreakFromSessions } from "@/lib/date-utils";
import { updateMissionProgress } from "@/features/daily-missions/services/missions.service";

const isUuid = (str: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);

export type ProgressStatus = "Not Started" | "In Progress" | "Mastered" | "Needs Revision";

export interface UserTopicProgress {
  id: string;
  user_id: string;
  topic_id: string;
  status: ProgressStatus;
  completed_at: string | null;
  updated_at: string;
}

export interface StudySession {
  id: string;
  user_id: string;
  subject_id?: string | null;
  chapter_id?: string | null;
  topic_id?: string | null;
  section_id?: string | null;
  activity_type?: string | null;
  completion_percentage?: number | null;
  duration_seconds: number;
  started_at: string;
  ended_at: string;
  xp_earned?: number | null; // For UI display, might not exist in db
  notes?: string | null; // Future ready
}

export async function deleteStudySessions(sessionIds: string[]): Promise<boolean> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;

  const { error } = await supabase
    .from("study_sessions")
    .delete()
    .eq("user_id", user.id)
    .in("id", sessionIds);
    
  if (error) {
    console.error("Error deleting study sessions:", error.message);
    return false;
  }
  notifyProgressUpdated(user.id);
  return true;
}

export async function clearAllStudySessions(): Promise<boolean> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;

  const { error } = await supabase
    .from("study_sessions")
    .delete()
    .eq("user_id", user.id);
    
  if (error) {
    console.error("Error clearing study sessions:", error.message);
    return false;
  }
  notifyProgressUpdated(user.id);
  return true;
}

export async function resetAccountProgress(): Promise<boolean> {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    // Execute atomic server-side RPC first
    const { error: rpcError } = await supabase.rpc("reset_user_account_progress", { p_user_id: user.id });

    if (rpcError) {
      console.warn("RPC reset_user_account_progress error/fallback:", rpcError.message);
      
      // Fallback: Delete across all progression tables directly
      await Promise.allSettled([
        supabase.from("user_topic_progress").delete().eq("user_id", user.id),
        supabase.from("study_sessions").delete().eq("user_id", user.id),
        supabase.from("user_achievements").delete().eq("user_id", user.id),
        supabase.from("daily_missions").delete().eq("user_id", user.id),
        supabase.from("progress").delete().eq("user_id", user.id),
        supabase.from("daily_progress").delete().eq("user_id", user.id),
        supabase.from("xp_history").delete().eq("user_id", user.id),
        supabase.from("user_resume_state").delete().eq("user_id", user.id),
        supabase.from("planner_events").update({ status: "pending" }).eq("user_id", user.id).eq("status", "completed"),
      ]);
    }

    notifyProgressUpdated(user.id);
    return true;
  } catch (err) {
    console.error("resetAccountProgress error:", err);
    return false;
  }
}

export async function getUserProgress(userId?: string, client?: SupabaseClient, strict = false): Promise<UserTopicProgress[]> {
  try {
    const supabase = client || createClient();
    
    const resolvedUserId = userId || (await supabase.auth.getUser()).data.user?.id;
    if (!resolvedUserId) return [];
    
    const { data: progress, error } = await supabase
      .from("user_topic_progress")
      .select("*")
      .eq("user_id", resolvedUserId);
      
    if (error) {
      if (strict) throw error;
      console.error("Error fetching user progress:", error.message, error.details, error.hint);
      return [];
    }
    
    return (progress || []) as UserTopicProgress[];
  } catch (err) {
    if (strict) throw err;
    console.error("getUserProgress error:", err);
    return [];
  }
}

export async function updateTopicProgress(topicId: string, status: ProgressStatus): Promise<UserTopicProgress | null> {
  const supabase = createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    console.error("updateTopicProgress: No authenticated user");
    return null;
  }
  
  const completedAt = status === "Mastered" ? new Date().toISOString() : null;
  
  const topicUuid = await getTopicUuid(topicId);
  if (!topicUuid || !isUuid(topicUuid)) {
    console.error(`updateTopicProgress: Could not resolve valid UUID for topic ID: ${topicId}. Got: ${topicUuid}`);
    return null;
  }

  const { data, error } = await supabase
    .from("user_topic_progress")
    .upsert({
      user_id: user.id,
      topic_id: topicUuid,
      status,
      completed_at: completedAt,
      updated_at: new Date().toISOString()
    }, { onConflict: 'user_id,topic_id' })
    .select()
    .single();
    
  if (error) {
    console.error("Error updating progress:", error.message, error.details, error.hint);
    return null;
  }
  
  if (status === "Mastered") {
    import("@/features/achievements/services/achievements.service")
      .then(({ AchievementsService }) => AchievementsService.evaluateAchievements(user.id))
      .catch((err) => console.error("Error evaluating achievements after topic update:", err));
  }

  notifyProgressUpdated(user.id);
  return data as UserTopicProgress;
}

export async function updateChapterProgress(subjectSlug: string, chapterSlug: string, status: ProgressStatus): Promise<UserTopicProgress[] | null> {
  const supabase = createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    console.error("updateChapterProgress: No authenticated user");
    return null;
  }

  // Get the chapter to find its topics
  const chapter = await getChapterBySlug(subjectSlug, chapterSlug);
  if (!chapter) {
    console.error("updateChapterProgress: Chapter not found");
    return null;
  }

  const topicUuids: string[] = [];
  
  await Promise.all(chapter.topics.map(async topic => {
    const topicUuid = await getTopicUuid(topic.id);
    if (topicUuid && isUuid(topicUuid)) {
      topicUuids.push(topicUuid);
    } else {
      console.warn(`updateChapterProgress: Skipped topic ${topic.id} because a valid UUID could not be resolved.`);
    }
  }));

  if (topicUuids.length === 0) return [];

  const isNewlyMastered = status === "Mastered" && chapter.status !== "Mastered" && chapter.completionPercentage < 100;
  
  const completedAt = status === "Mastered" ? new Date().toISOString() : null;
  const updatedAt = new Date().toISOString();

  const upsertData = topicUuids.map(uuid => ({
    user_id: user.id,
    topic_id: uuid,
    status,
    completed_at: completedAt,
    updated_at: updatedAt
  }));

  const { data, error } = await supabase
    .from("user_topic_progress")
    .upsert(upsertData, { onConflict: 'user_id,topic_id' })
    .select();

  if (error) {
    console.error("Error updating chapter progress:", error.message, error.details, error.hint);
    return null;
  }

  if (isNewlyMastered) {
    try {
      await updateMissionProgress("chapter_completion", 1);
      await NotificationService.createNotification({
        userId: user.id,
        type: "achievement",
        title: "Chapter Mastered!",
        message: `Outstanding! You have mastered all topics in "${chapter.title}".`,
        metadata: { chapterId: chapter.id, chapterSlug: chapter.slug },
      });
    } catch (err) {
      console.error("Error updating mission progress for chapter:", err);
    }
  }

  if (status === "Mastered") {
    import("@/features/achievements/services/achievements.service")
      .then(({ AchievementsService }) => AchievementsService.evaluateAchievements(user.id))
      .catch((err) => console.error("Error evaluating achievements after chapter update:", err));
  }

  notifyProgressUpdated(user.id);
  return (data || []) as UserTopicProgress[];
}

export async function updateSubjectProgress(subjectSlug: string, status: ProgressStatus): Promise<UserTopicProgress[] | null> {
  const supabase = createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    console.error("updateSubjectProgress: No authenticated user");
    return null;
  }

  // Get the subject to find all topics across all chapters
  const subject = await getSubjectBySlug(subjectSlug);
  if (!subject) {
    console.error("updateSubjectProgress: Subject not found");
    return null;
  }

  let newlyMasteredChaptersCount = 0;
  if (status === "Mastered") {
    newlyMasteredChaptersCount = subject.chapters.filter(
      c => c.status !== "Mastered" && c.completionPercentage < 100
    ).length;
  }

  const completedAt = status === "Mastered" ? new Date().toISOString() : null;
  const updatedAt = new Date().toISOString();
  
  const upsertData: { user_id: string; topic_id: string; status: ProgressStatus; completed_at: string | null; updated_at: string }[] = [];

  for (const chapter of subject.chapters) {
    for (const topic of chapter.topics) {
      const topicUuid = await getTopicUuid(topic.id);
      if (topicUuid && isUuid(topicUuid)) {
        upsertData.push({
          user_id: user.id,
          topic_id: topicUuid,
          status,
          completed_at: completedAt,
          updated_at: updatedAt
        });
      } else {
        console.warn(`updateSubjectProgress: Skipped topic ${topic.id} because a valid UUID could not be resolved.`);
      }
    }
  }

  if (upsertData.length === 0) return [];

  const { data, error } = await supabase
    .from("user_topic_progress")
    .upsert(upsertData, { onConflict: 'user_id,topic_id' })
    .select();

  if (error) {
    console.error("Error updating subject progress:", error.message, error.details, error.hint);
    return null;
  }

  if (status === "Mastered" && newlyMasteredChaptersCount > 0) {
    try {
      await updateMissionProgress("chapter_completion", newlyMasteredChaptersCount);
    } catch (err) {
      console.error("Error updating mission progress for subject completion:", err);
    }
  }

  if (status === "Mastered") {
    import("@/features/achievements/services/achievements.service")
      .then(({ AchievementsService }) => AchievementsService.evaluateAchievements(user.id))
      .catch((err) => console.error("Error evaluating achievements after subject update:", err));
  }

  notifyProgressUpdated(user.id);
  return (data || []) as UserTopicProgress[];
}

export async function getStudySessions(
  limit?: number,
  userId?: string,
  offset?: number,
  client?: SupabaseClient,
  strict = false,
): Promise<StudySession[]> {
  const supabase = client || createClient();
  const resolvedUserId = userId || (await supabase.auth.getUser()).data.user?.id;
  if (!resolvedUserId) return [];

  let query = supabase
    .from("study_sessions")
    .select("*")
    .eq("user_id", resolvedUserId)
    .order("started_at", { ascending: false })
    .order("id", { ascending: false });

  if (typeof limit === "number" && limit > 0) {
    if (typeof offset === "number" && offset > 0) {
      query = query.range(offset, offset + limit - 1);
    } else {
      query = query.limit(limit);
    }
  }

  const { data, error } = await query;

  if (error) {
    if (strict) throw error;
    console.error("Error fetching study sessions:", error.message, error.details, error.hint);
    return [];
  }

  return (data as StudySession[]) || [];
}

/** Resolve stored database IDs to the same IDs used by syllabus and analytics views. */
export function resolveSessionSubjects(sessions: StudySession[], syllabus: Subject[]): StudySession[] {
  const chapters = new Map<string, { chapterId: string; subjectId: string }>();
  const subjects = new Map<string, string>();
  for (const subject of syllabus) {
    subjects.set(subject.id, subject.slug);
    const subjectUuid = getSubjectUuidSync(subject.slug);
    if (subjectUuid) subjects.set(subjectUuid, subject.slug);
    for (const chapter of subject.chapters) {
      const entry = { chapterId: chapter.id, subjectId: subject.slug };
      chapters.set(chapter.id, entry);
      chapters.set(chapter.slug, entry);
      const chapterUuid = getChapterUuidSync(chapter.id);
      if (chapterUuid) chapters.set(chapterUuid, entry);
    }
  }

  return sessions.map((session) => {
    const chapter = session.chapter_id ? chapters.get(session.chapter_id) : undefined;
    const subject = session.subject_id ? subjects.get(session.subject_id) : undefined;
    return {
      ...session,
      chapter_id: chapter?.chapterId ?? session.chapter_id,
      subject_id: chapter?.subjectId ?? subject ?? session.subject_id,
    };
  });
}

import { getSyllabus, getChapterBySlug, getSubjectBySlug, type Subject } from "@/features/syllabus/services/syllabus";
import { calculateXPAndLevel, getAchievements, generateXPEvents } from "@/features/gamification/services/gamification";
import { AchievementsService } from "@/features/achievements/services/achievements.service";
import type { PlannerEvent } from "@/features/planner/services/planner.service";
import { getTodayMissions, getAllCompletedMissions } from "@/features/daily-missions/services/missions.service";

export interface CriticalDashboardMetrics {
  masteredTopics: number;
  inProgressTopics: number;
  studyTimeFormatted: string;
  totalDurationSeconds: number;
  sessionsCount: number;
  todayStudyHours: number;
  todayStudyMinutes: number;
  todayStudyTimeFormatted: string;
  topicsCompletedToday: number;
  currentStreak: number;
  lastActiveChapter: {
    subjectSlug: string;
    subjectName: string;
    chapterSlug: string;
    chapterTitle: string;
  } | null;
  weeklyStudyHours: number;
  study_sessions: StudySession[];
  progress: UserTopicProgress[];
  syllabus: Subject[];
}

export interface SecondaryDashboardMetrics {
  xpDetails: ReturnType<typeof calculateXPAndLevel>;
  achievements: ReturnType<typeof getAchievements>;
  todaysEvents: PlannerEvent[];
  dailyMissions: Awaited<ReturnType<typeof getTodayMissions>>;
  xpEvents: ReturnType<typeof generateXPEvents>;
}

export type CompleteDashboardMetrics = CriticalDashboardMetrics & SecondaryDashboardMetrics;

/**
 * Fast above-the-fold critical metrics loader.
 * Queries only user_topic_progress and study_sessions and calculates streak/stats.
 */
export async function getCriticalDashboardMetrics(userId?: string, client?: SupabaseClient): Promise<CriticalDashboardMetrics> {
  const supabase = client || createClient();
  const resolvedUserId = userId || (await supabase.auth.getUser()).data.user?.id;

  const [progress, storedSessions] = await Promise.all([
    getUserProgress(resolvedUserId, supabase, true),
    getStudySessions(undefined, resolvedUserId, undefined, supabase, true),
  ]);

  const syllabus = await getSyllabus(progress, supabase);
  const sessions = resolveSessionSubjects(storedSessions, syllabus);

  const masteredTopicsSet = new Set(
    progress
      .filter((p) => p.status?.toLowerCase() === "mastered")
      .map((p) => p.topic_id)
  );
  const inProgressTopicsSet = new Set(
    progress
      .filter((p) => p.status?.toLowerCase() === "in progress")
      .map((p) => p.topic_id)
  );
  const masteredCount = masteredTopicsSet.size;
  const inProgressCount = inProgressTopicsSet.size;

  // Overall totals
  const totalDurationSeconds = sessions.reduce((acc, s) => acc + s.duration_seconds, 0);
  const studyHours = Math.floor(totalDurationSeconds / 3600);
  const studyMinutes = Math.floor((totalDurationSeconds % 3600) / 60);

  // Today stats in consistent IST
  const todayDateStr = getLocalISTDateString();
  const todaySessions = sessions.filter((s) => getLocalISTDateString(s.started_at) === todayDateStr);
  const todayDurationSeconds = todaySessions.reduce((acc, s) => acc + s.duration_seconds, 0);
  const todayStudyHours = Math.floor(todayDurationSeconds / 3600);
  const todayStudyMinutes = Math.floor((todayDurationSeconds % 3600) / 60);
  const todayStudyTimeFormatted =
    todayStudyHours > 0 ? `${todayStudyHours}h ${todayStudyMinutes}m` : `${todayStudyMinutes}m`;

  const topicsCompletedToday = progress.filter(
    (p) => p.status?.toLowerCase() === "mastered" && p.completed_at && getLocalISTDateString(p.completed_at) === todayDateStr
  ).length;

  // Streak Calculation in consistent IST
  const currentStreak = calculateStreakFromSessions(sessions);

  // Last active chapter for Continue Learning
  let lastActiveChapter = null;
  const lastChapterId = sessions.find((s) => s.chapter_id)?.chapter_id;
  if (lastChapterId) {
    for (const sub of syllabus) {
      const chap = sub.chapters.find((c) => c.id === lastChapterId);
      if (chap) {
        lastActiveChapter = {
          subjectSlug: sub.slug,
          subjectName: sub.name,
          chapterSlug: chap.slug,
          chapterTitle: chap.title,
        };
        break;
      }
    }
  }

  // Weekly stats
  const startOfWeek = new Date();
  startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay()); // Sunday
  startOfWeek.setHours(0, 0, 0, 0);

  const weeklySessions = sessions.filter((s) => new Date(s.started_at) >= startOfWeek);
  const weeklyDurationSeconds = weeklySessions.reduce((acc, s) => acc + s.duration_seconds, 0);
  const weeklyStudyHours = Math.floor(weeklyDurationSeconds / 3600);

  return {
    masteredTopics: masteredCount,
    inProgressTopics: inProgressCount,
    studyTimeFormatted: `${studyHours}h ${studyMinutes}m`,
    totalDurationSeconds,
    sessionsCount: sessions.length,
    todayStudyHours,
    todayStudyMinutes,
    todayStudyTimeFormatted,
    topicsCompletedToday,
    currentStreak,
    lastActiveChapter,
    syllabus,
    weeklyStudyHours,
    study_sessions: sessions,
    progress,
  };
}

/**
 * Secondary background metrics loader (planner events, daily missions, achievements, xp details).
 */
export async function getSecondaryDashboardMetrics(
  userId?: string,
  preloadedSessions?: StudySession[],
  preloadedProgress?: UserTopicProgress[],
  preloadedSyllabus?: Subject[],
  currentStreak: number = 0,
  client?: SupabaseClient
): Promise<SecondaryDashboardMetrics> {
  const supabase = client || createClient();
  const resolvedUserId = userId || (await supabase.auth.getUser()).data.user?.id;

  const sessions = preloadedSessions ?? (await getStudySessions(undefined, resolvedUserId, undefined, supabase));
  const progress = preloadedProgress ?? (await getUserProgress(resolvedUserId, supabase));
  const syllabus = preloadedSyllabus ?? (await getSyllabus(progress, supabase));

  const day = getISTDayBounds();
  const plannerRequest = resolvedUserId
    ? supabase.from("planner_events").select("*").eq("user_id", resolvedUserId)
      .gte("start_time", day.start)
      .lt("start_time", day.end)
      .order("start_time")
    : Promise.resolve({ data: [], error: null });
  const [planner, realAchievements, missionMetrics] = await Promise.all([
    plannerRequest,
    AchievementsService.getUserAchievements(resolvedUserId, { client: supabase }).catch(() => []),
    (async () => {
      // Reconciliation can award XP; read the totals after it finishes.
      const dailyMissions = await getTodayMissions(resolvedUserId);
      const [allCompletedMissions, totalXP] = await Promise.all([
        getAllCompletedMissions(resolvedUserId),
        resolvedUserId ? supabase.rpc("calculate_user_total_xp", { p_user_id: resolvedUserId }) : Promise.resolve({ data: null }),
      ]);
      return { dailyMissions, allCompletedMissions, totalXP };
    })(),
  ]);
  if (planner.error) console.error("Failed to load today’s planner events:", planner.error);
  const todaysEvents = (planner.data ?? []) as PlannerEvent[];
  const { dailyMissions, allCompletedMissions, totalXP: rpcTotalXPRes } = missionMetrics;

  const canonicalTotalXP = typeof rpcTotalXPRes?.data === "number" ? Number(rpcTotalXPRes.data) : null;

  // Gamification
  const unlockedAchievementsList = realAchievements.filter((a) => a.unlocked);
  const achievementXP = unlockedAchievementsList.reduce((sum, a) => sum + (a.xp_reward || 0), 0);

  const xpDetails = calculateXPAndLevel(
    sessions,
    progress,
    syllabus,
    allCompletedMissions,
    achievementXP,
    canonicalTotalXP
  );
  const achievements =
    realAchievements.length > 0
      ? realAchievements.map((a) => ({
          id: a.id,
          title: a.title,
          description: a.description,
          icon: a.icon,
          unlocked: a.unlocked,
          unlockedAt: a.unlocked_at || undefined,
          category: a.category,
          current_progress: a.current_progress,
          requirement_value: a.requirement_value,
          progress_percentage: a.progress_percentage,
          requirement_type: a.requirement_type,
          xp_reward: a.xp_reward,
        }))
      : getAchievements(sessions, progress, syllabus, currentStreak);
  const xpEvents = generateXPEvents(sessions, progress, syllabus, allCompletedMissions, unlockedAchievementsList);

  return {
    xpDetails,
    achievements,
    todaysEvents,
    dailyMissions,
    xpEvents,
  };
}

// Only successful writes publish this event. Refresh readers never emit it.
export function notifyProgressUpdated(userId: string): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("jee-pro:progress-updated", { detail: { userId } }));
  }
}

export async function getDashboardMetrics(
  userId: string,
  client: SupabaseClient,
): Promise<CompleteDashboardMetrics> {
  const critical = await getCriticalDashboardMetrics(userId, client);
  const secondary = await getSecondaryDashboardMetrics(
    userId, critical.study_sessions, critical.progress, critical.syllabus, critical.currentStreak, client,
  );
  return { ...critical, ...secondary };
}

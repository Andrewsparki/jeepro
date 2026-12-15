export const XP_CONFIG = {
  // Duration based rewards
  PER_MINUTE_MULTIPLIER: 2, // 2 XP per minute of focus
  
  // Activity base rewards (added on top of duration)
  ACTIVITIES: {
    STUDY_GUIDE: 5,
    FORMULA_SHEET: 8,
    PRACTICE: 15,
    PYQS: 20,
    FLASHCARDS: 10,
    REVISION: 12,
    MOCK_TEST: 50,
  },
  
  // Progression thresholds
  LEVELING: {
    BASE_LEVEL_XP: 500, // XP needed for Level 2
    LEVEL_MULTIPLIER: 1.5, // Scaling factor for next levels
  },
  
  // Streaks & Multipliers
  STREAK: {
    MILESTONE_DAYS: [7, 14, 30, 50, 100],
    MILESTONE_BONUS_XP: 100, // Flat bonus when hitting a milestone
  },

  // Task Completion
  MILESTONES: {
    TOPIC_COMPLETED: 50,
    CHAPTER_COMPLETED: 200,
    SUBJECT_COMPLETED: 1000,
    DAILY_MISSION_COMPLETED: 25,
    ALL_DAILY_MISSIONS_COMPLETED: 100
  }
};

export type ActivityType = "Study Guide" | "Formula Sheet" | "Practice" | "PYQs" | "Flashcards" | "AI Tutor" | "Revision" | "Mock Test" | "Planner" | "Focus";

export function getXPForActivity(activity?: ActivityType | null): number {
  if (!activity) return 0;
  switch (activity) {
    case "Study Guide": return XP_CONFIG.ACTIVITIES.STUDY_GUIDE;
    case "Formula Sheet": return XP_CONFIG.ACTIVITIES.FORMULA_SHEET;
    case "Practice": return XP_CONFIG.ACTIVITIES.PRACTICE;
    case "PYQs": return XP_CONFIG.ACTIVITIES.PYQS;
    case "Flashcards": return XP_CONFIG.ACTIVITIES.FLASHCARDS;
    case "Revision": return XP_CONFIG.ACTIVITIES.REVISION;
    case "Mock Test": return XP_CONFIG.ACTIVITIES.MOCK_TEST;
    default: return 0;
  }
}

/**
 * Single source of truth for Session XP Calculation.
 * Session XP = (Duration in minutes * Per minute multiplier) + Activity Bonus
 */
export function calculateSessionXP(durationSeconds: number, activityType?: ActivityType | null): number {
  if (durationSeconds < 60) {
    return 0;
  }
  const minutes = Math.floor(durationSeconds / 60);
  const durationXP = minutes * XP_CONFIG.PER_MINUTE_MULTIPLIER;
  const bonusXP = getXPForActivity(activityType);
  return durationXP + bonusXP;
}

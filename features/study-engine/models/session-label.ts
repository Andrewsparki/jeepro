export function getSessionActivityLabel(session: { activity_type?: string | null; chapter_id?: string | null }) {
  const activity = session.activity_type?.trim();
  switch (activity?.toLowerCase()) {
    case "focus":
    case "focus_timer":
      return "Focus session";
    case "deep_work":
      // Older releases used this for both Focus and the regular study timer.
      return session.chapter_id ? "Chapter study" : "Timed study";
    case "planner":
      return "Planned study";
    case "open_study":
      return "General study";
    default:
      return activity || (session.chapter_id ? "Chapter study" : "Study session");
  }
}

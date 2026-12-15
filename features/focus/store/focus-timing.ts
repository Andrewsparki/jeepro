type FocusTiming = {
  timerMode: string;
  phase: "study" | "shortBreak" | "longBreak";
  defaultStudyTime: number;
  defaultBreakTime: number;
  isActive: boolean;
  lastResumeTime: number | null;
  phaseAccumulated: number;
  sessionAccumulated: number;
};

export function getFocusPhaseTime(state: Pick<FocusTiming, "timerMode" | "phase" | "defaultStudyTime" | "defaultBreakTime">) {
  if (state.timerMode === "stopwatch") return 0;
  if (state.phase === "study") return state.defaultStudyTime;
  return state.defaultBreakTime * (state.phase === "longBreak" ? 4 : 1);
}

export function getFocusElapsed(state: FocusTiming, now: number) {
  const delta = state.isActive && state.lastResumeTime !== null
    ? Math.max(0, now - state.lastResumeTime) / 1000
    : 0;
  return {
    phaseSeconds: state.phaseAccumulated + delta,
    studySeconds: state.sessionAccumulated + (state.phase === "study" ? delta : 0),
  };
}

export function getRecordableFocusTime(state: FocusTiming, now: number) {
  const elapsed = getFocusElapsed(state, now);
  const total = getFocusPhaseTime(state);
  // A delayed callback in a hidden tab must not add minutes after expiry.
  const overrun = state.phase === "study" && total > 0
    ? Math.max(0, elapsed.phaseSeconds - total)
    : 0;
  return {
    durationSeconds: Math.max(0, Math.floor(elapsed.studySeconds - overrun)),
    endedAt: new Date(now - overrun * 1000),
  };
}

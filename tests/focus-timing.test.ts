import test from "node:test";
import assert from "node:assert/strict";
import { getRecordableFocusTime } from "../features/focus/store/focus-timing";
import { getISTDayBounds } from "../lib/date-utils";

const timer = {
  timerMode: "pomodoro",
  phase: "study" as const,
  defaultStudyTime: 1500,
  defaultBreakTime: 300,
  isActive: true,
  lastResumeTime: 1_000_000,
  phaseAccumulated: 900,
  sessionAccumulated: 900,
};

test("a delayed countdown callback records time only up to expiry", () => {
  const time = getRecordableFocusTime(timer, 1_950_000);
  assert.equal(time.durationSeconds, 1500);
  assert.equal(time.endedAt.getTime(), 1_600_000);
});

test("a running break never adds time to the last study block", () => {
  const time = getRecordableFocusTime({ ...timer, phase: "shortBreak", phaseAccumulated: 0 }, 1_250_000);
  assert.equal(time.durationSeconds, 900);
});

test("the same IST boundary is used for the planner and mission reads", () => {
  assert.deepEqual(getISTDayBounds("2026-12-15"), {
    start: "2026-12-14T18:30:00.000Z",
    end: "2026-12-15T18:30:00.000Z",
  });
});

"use client";

import { useMemo, useSyncExternalStore } from "react";
import { toast } from "sonner";

export const reviewKey = "jeepro:boards-question-review:v1";
export const attemptKey = "jeepro:boards-attempts:v1";
export const daysKey = "jeepro:boards-practice-days:v1";
export const planKey = "jeepro:boards-weekly-plan:v1";
export const notesKey = "jeepro:boards-session-notes:v1";
export const setsKey = "jeepro:boards-question-sets:v1";
export type Attempt = { day: string; confidence: number; correct: boolean; reason: string };

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("boards-study", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("boards-study", callback);
  };
}

export function readRecord<T>(key: string): Record<string, T> {
  try {
    return parseRecord<T>(localStorage.getItem(key) ?? "{}");
  } catch {
    return {};
  }
}

function parseRecord<T>(raw: string): Record<string, T> {
  try {
    const value = JSON.parse(raw);
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

export function updateRecord<T>(key: string, id: string, value: T | null) {
  const record = readRecord<T>(key);
  if (value === null) delete record[id];
  else record[id] = value;
  try {
    localStorage.setItem(key, JSON.stringify(record));
    window.dispatchEvent(new Event("boards-study"));
    return true;
  } catch {
    toast.error("Could not save on this device.");
    return false;
  }
}

export function useRecord<T>(key: string) {
  const raw = useSyncExternalStore(subscribe, () => {
    try {
      return localStorage.getItem(key) ?? "{}";
    } catch {
      return "{}";
    }
  }, () => "{}");
  return useMemo(() => parseRecord<T>(raw), [raw]);
}

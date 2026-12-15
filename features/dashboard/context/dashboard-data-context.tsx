"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  getCriticalDashboardMetrics,
  getSecondaryDashboardMetrics,
  type CriticalDashboardMetrics,
  type SecondaryDashboardMetrics,
  type CompleteDashboardMetrics,
} from "@/features/study/services/progress";
import { useStudySession } from "@/features/study/context/study-session-context";
import { getISTDayBounds } from "@/lib/date-utils";
import { useAuth } from "@/features/auth/components/auth-provider";
import { createRefreshQueue } from "../services/refresh-queue";

export type { CriticalDashboardMetrics, SecondaryDashboardMetrics, CompleteDashboardMetrics };
export type DashboardMetrics = CompleteDashboardMetrics;

interface DashboardData {
  criticalMetrics: CriticalDashboardMetrics | null;
  secondaryMetrics: SecondaryDashboardMetrics | null;
  metrics: CompleteDashboardMetrics | null;
  loadError: boolean;
  refreshMetrics: () => Promise<void>;
  seedMetrics: (metrics: CompleteDashboardMetrics) => void;
}

const DashboardDataContext = createContext<DashboardData | null>(null);

const updateEvents = [
  "jee-pro:study-session-completed",
  "jee-pro:progress-updated",
  "jee-pro:achievement-unlocked",
  "jee-pro:achievement-progress-updated",
  "jee-pro:planner-updated",
];

export function DashboardDataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  // All account data and in-flight work belong to this account only.
  return <AccountDashboardData key={user?.id} userId={user?.id}>{children}</AccountDashboardData>;
}

function AccountDashboardData({ children, userId }: { children: ReactNode; userId?: string }) {
  const { refreshKey } = useStudySession();
  const [criticalMetrics, setCriticalMetrics] = useState<CriticalDashboardMetrics | null>(null);
  const [secondaryMetrics, setSecondaryMetrics] = useState<SecondaryDashboardMetrics | null>(null);
  const [loadError, setLoadError] = useState(false);
  const queue = useRef<(() => Promise<void>) | null>(null);
  const seededOrLoaded = useRef(false);
  const previousRefreshKey = useRef(refreshKey);

  const refreshMetrics = useCallback(async () => {
    await queue.current?.();
  }, []);

  const seedMetrics = useCallback((metrics: CompleteDashboardMetrics) => {
    if (!userId || seededOrLoaded.current) return;
    seededOrLoaded.current = true;
    setCriticalMetrics(metrics);
    setSecondaryMetrics(metrics);
    setLoadError(false);
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    const request = createRefreshQueue(async () => {
      if (!active) return;
      setLoadError(false);
      try {
        const critical = await getCriticalDashboardMetrics(userId);
        if (!active) return;
        seededOrLoaded.current = true;
        // Let the first critical response render while secondary data loads.
        setCriticalMetrics((previous) => previous ?? critical);
        const secondary = await getSecondaryDashboardMetrics(
          userId, critical.study_sessions, critical.progress, critical.syllabus, critical.currentStreak,
        );
        if (!active) return;
        setCriticalMetrics(critical);
        setSecondaryMetrics(secondary);
      } catch (error) {
        console.error("Failed to refresh dashboard data", error);
        if (active) setLoadError(true);
      }
    });
    queue.current = request;
    // The route can supply a server snapshot before a client read is needed.
    const timer = window.setTimeout(() => {
      if (!seededOrLoaded.current) void request();
    }, 0);
    return () => {
      active = false;
      queue.current = null;
      window.clearTimeout(timer);
    };
  }, [userId]);

  const scheduledRefresh = useRef<number | undefined>(undefined);
  const scheduleRefresh = useCallback(() => {
    if (scheduledRefresh.current !== undefined) return;
    scheduledRefresh.current = window.setTimeout(() => {
      scheduledRefresh.current = undefined;
      void refreshMetrics();
    }, 100);
  }, [refreshMetrics]);

  useEffect(() => {
    if (!userId) return;
    const onUpdate = (event: Event) => {
      const owner = (event as CustomEvent<{ userId?: string }>).detail?.userId;
      if (!owner || owner === userId) scheduleRefresh();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") scheduleRefresh();
    };
    let midnightTimer: number;
    const scheduleMidnight = () => {
      midnightTimer = window.setTimeout(() => {
        scheduleRefresh();
        scheduleMidnight();
      }, Math.max(100, Date.parse(getISTDayBounds().end) - Date.now()));
    };
    scheduleMidnight();
    for (const event of updateEvents) window.addEventListener(event, onUpdate);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", scheduleRefresh);
    return () => {
      for (const event of updateEvents) window.removeEventListener(event, onUpdate);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", scheduleRefresh);
      window.clearTimeout(midnightTimer);
      window.clearTimeout(scheduledRefresh.current);
      scheduledRefresh.current = undefined;
    };
  }, [scheduleRefresh, userId]);

  useEffect(() => {
    if (refreshKey === previousRefreshKey.current) return;
    previousRefreshKey.current = refreshKey;
    if (userId) scheduleRefresh();
  }, [refreshKey, scheduleRefresh, userId]);

  const value = useMemo<DashboardData>(() => ({
    criticalMetrics,
    secondaryMetrics,
    metrics: criticalMetrics && secondaryMetrics ? { ...criticalMetrics, ...secondaryMetrics } : null,
    loadError,
    refreshMetrics,
    seedMetrics,
  }), [criticalMetrics, secondaryMetrics, loadError, refreshMetrics, seedMetrics]);

  return <DashboardDataContext.Provider value={value}>{children}</DashboardDataContext.Provider>;
}

export function useDashboardData() {
  const context = useContext(DashboardDataContext);
  if (!context) throw new Error("useDashboardData must be used within a DashboardDataProvider");
  return context;
}

export function useOptionalDashboardData() {
  return useContext(DashboardDataContext);
}

"use client";

import { useEffect } from "react";
import { useAuth } from "@/features/auth/components/auth-provider";
import { useDashboardData, type CompleteDashboardMetrics } from "@/features/dashboard/context/dashboard-data-context";
import { DashboardContent } from "./dashboard-content";

export function DashboardPageBridge({ initialMetrics, owner }: {
  initialMetrics: CompleteDashboardMetrics | null;
  owner?: string;
}) {
  const { user, isLoading } = useAuth();
  const { seedMetrics } = useDashboardData();
  const sameAccount = Boolean(owner && user?.id === owner);

  useEffect(() => {
    if (sameAccount && initialMetrics) seedMetrics(initialMetrics);
  }, [sameAccount, initialMetrics, seedMetrics]);

  return <DashboardContent initialMetrics={sameAccount || (isLoading && !user) ? initialMetrics : null} />;
}

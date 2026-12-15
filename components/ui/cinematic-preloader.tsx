"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/features/auth/components/auth-provider";
import { usePerformance } from "@/lib/performance-context";

const workspaceRoutes = [
  "/dashboard", "/chat", "/friends", "/groups", "/leaderboard", "/achievements", "/admin",
];

export function AppBootGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { isLoading } = useAuth();
  const { loadingScreenAnimations, isReducedMotion } = usePerformance();
  const workspace = workspaceRoutes.some((route) => pathname === route || pathname?.startsWith(route + "/"));
  const eligible = workspace && isLoading && loadingScreenAnimations && !isReducedMotion;
  const [show, setShow] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setShow(eligible), eligible ? 180 : 0);
    return () => window.clearTimeout(timer);
  }, [eligible]);

  return <>
    {children}
    {eligible && show && (
      <div role="status" className="workspace-boot-status pointer-events-none fixed bottom-5 left-1/2 z-[9999] flex max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-border bg-background px-4 py-2.5 text-sm text-foreground shadow-lg">
        <span aria-hidden className="size-2 animate-pulse rounded-full bg-accent" />
        Opening your workspace…
      </div>
    )}
  </>;
}

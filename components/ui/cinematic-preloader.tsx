"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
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
  const enabled = workspace && loadingScreenAnimations && !isReducedMotion;
  const startedAt = useRef(0);
  const [visible, setVisible] = useState(false);
  const [stalled, setStalled] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    startedAt.current = performance.now();
    const timer = window.setTimeout(() => {
      setVisible(true);
      setStalled(false);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    const timer = isLoading
      ? window.setTimeout(() => setStalled(true), 6500)
      : window.setTimeout(() => setVisible(false), Math.max(0, 600 - (performance.now() - startedAt.current)));
    return () => window.clearTimeout(timer);
  }, [enabled, isLoading]);

  return <>
    {children}
    <AnimatePresence>
      {enabled && visible && (
        <motion.div
          key="workspace-opening"
          className="fixed inset-0 z-[9999]"
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
        >
          <CinematicPreloader visible isStalled={stalled} onRetry={() => window.location.reload()} />
        </motion.div>
      )}
    </AnimatePresence>
  </>;
}

export function CinematicPreloader({
  visible,
  isStalled = false,
  onRetry,
}: {
  visible: boolean;
  isStalled?: boolean;
  onRetry?: () => void;
}) {
  const { isReducedMotion, loadingScreenAnimations } = usePerformance();
  const shouldReduceMotion = isReducedMotion || !loadingScreenAnimations;

  if (shouldReduceMotion) {
    return <div role="status" className="absolute inset-0 grid place-content-center gap-3 bg-background p-6 text-center text-foreground">
      <p className="font-semibold">JEE Pro</p>
      <p className="app-copy">Preparing your workspace…</p>
    </div>;
  }


  return (
    <div
      className="absolute inset-0 overflow-hidden bg-background text-foreground flex flex-col items-center justify-center select-none"
      role="status"
      aria-live="polite"
      aria-busy={visible}
    >
      {/* Subtle Specular Top Highlight */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--accent)]/30 to-transparent pointer-events-none" />

      {/* Radial Background Atmospheric Sheen */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,var(--accent-soft),transparent_65%)] pointer-events-none" />

      {/* Centerpiece Container with coordinated entrance */}
      <motion.div
        initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex flex-col items-center justify-center gap-6 px-6 text-center max-w-sm w-full"
      >
        {/* Layered Knowledge Architecture Emblem */}
        <div className="relative">
          {/* Subtle Ambient Backlight Sheen with gentle breathing pulse */}
          <motion.div
            initial={shouldReduceMotion ? { opacity: 0.4 } : { opacity: 0, scale: 0.85 }}
            animate={
              shouldReduceMotion
                ? { opacity: 0.4 }
                : {
                    opacity: [0.35, 0.7, 0.35],
                    scale: [0.95, 1.08, 0.95],
                  }
            }
            transition={{
              duration: 2.6,
              repeat: Number.POSITIVE_INFINITY,
              ease: "easeInOut",
            }}
            className="absolute -inset-3 rounded-2xl bg-[var(--accent)]/20 blur-xl pointer-events-none"
          />

          {/* Obsidian Squircle Container */}
          <motion.div
            initial={shouldReduceMotion ? {} : { scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-card border border-border shadow-[0_12px_36px_rgba(0,0,0,0.7),inset_0_1px_1px_rgba(255,255,255,0.12)]"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-8 h-8 text-foreground overflow-visible"
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {/* Layer 1: Top syllabus cap (Electric Blue apex) */}
              <motion.path
                d="M12 2L2 7l10 5 10-5-10-5z"
                stroke="var(--accent)"
                initial={shouldReduceMotion ? {} : { pathLength: 0, opacity: 0, y: -4 }}
                animate={
                  shouldReduceMotion
                    ? { pathLength: 1, opacity: 1, y: 0 }
                    : {
                        pathLength: 1,
                        opacity: 1,
                        y: [0, -3, 0],
                      }
                }
                transition={
                  shouldReduceMotion
                    ? { duration: 0.2 }
                    : {
                        pathLength: { duration: 0.75, ease: [0.16, 1, 0.3, 1] },
                        opacity: { duration: 0.4 },
                        y: {
                          duration: 2.6,
                          repeat: Number.POSITIVE_INFINITY,
                          ease: "easeInOut",
                          delay: 0.75,
                        },
                      }
                }
              />

              {/* Layer 2: Middle problem-solving tier */}
              <motion.path
                d="M2 12l10 5 10-5"
                stroke="var(--foreground)"
                initial={shouldReduceMotion ? {} : { pathLength: 0, opacity: 0 }}
                animate={
                  shouldReduceMotion
                    ? { pathLength: 1, opacity: 0.9 }
                    : {
                        pathLength: 1,
                        opacity: [0.8, 1, 0.8],
                      }
                }
                transition={
                  shouldReduceMotion
                    ? { duration: 0.2 }
                    : {
                        pathLength: { duration: 0.75, delay: 0.14, ease: [0.16, 1, 0.3, 1] },
                        opacity: {
                          duration: 2.6,
                          repeat: Number.POSITIVE_INFINITY,
                          ease: "easeInOut",
                          delay: 0.89,
                        },
                      }
                }
              />

              {/* Layer 3: Bottom revision foundation */}
              <motion.path
                d="M2 17l10 5 10-5"
                stroke="var(--muted-foreground)"
                initial={shouldReduceMotion ? {} : { pathLength: 0, opacity: 0, y: 4 }}
                animate={
                  shouldReduceMotion
                    ? { pathLength: 1, opacity: 0.75, y: 0 }
                    : {
                        pathLength: 1,
                        opacity: [0.7, 0.95, 0.7],
                        y: [0, 3, 0],
                      }
                }
                transition={
                  shouldReduceMotion
                    ? { duration: 0.2 }
                    : {
                        pathLength: { duration: 0.75, delay: 0.28, ease: [0.16, 1, 0.3, 1] },
                        opacity: { duration: 0.4, delay: 0.28 },
                        y: {
                          duration: 2.6,
                          repeat: Number.POSITIVE_INFINITY,
                          ease: "easeInOut",
                          delay: 1.03,
                        },
                      }
                }
              />
            </svg>
          </motion.div>
        </div>

        {/* Brand Name & Human-Readable Status */}
        <motion.div
          initial={shouldReduceMotion ? {} : { opacity: 0, y: 8, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.5, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-2"
        >
          <div className="flex items-center justify-center gap-2.5 font-mono text-xs font-bold tracking-[0.28em] text-muted-foreground uppercase">
            <span>JEE</span>
            <span className="text-foreground font-extrabold">PRO</span>
            <span className="w-1.5 h-1.5 rounded-full bg-accent shadow-[0_0_10px_var(--accent-glow)] animate-pulse ml-0.5" />
          </div>

          <h1 className="text-sm font-medium text-foreground/95 tracking-tight">
            {isStalled ? "Connecting to workspace..." : "Preparing your workspace"}
          </h1>
        </motion.div>

        {/* Polished Hairline Progress Indicator */}
        <motion.div
          initial={shouldReduceMotion ? {} : { opacity: 0, scaleX: 0.8 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ duration: 0.4, delay: 0.22, ease: "easeOut" }}
          className="w-48 max-w-[70vw] h-[3px] rounded-full bg-surface overflow-hidden relative shadow-inner"
          role="progressbar"
          aria-label="Loading workspace"
        >
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-transparent via-[var(--accent)] to-[var(--foreground)]/90 shadow-[0_0_12px_var(--accent-glow)]"
            initial={shouldReduceMotion ? { width: "100%" } : { x: "-100%", width: "35%" }}
            animate={
              shouldReduceMotion
                ? { opacity: [0.4, 0.9, 0.4] }
                : {
                    x: ["-100%", "200%"],
                    width: ["30%", "45%", "30%"],
                  }
            }
            transition={
              shouldReduceMotion
                ? {
                    duration: 1.5,
                    repeat: Number.POSITIVE_INFINITY,
                    ease: "easeInOut",
                  }
                : {
                    duration: 1.4,
                    repeat: Number.POSITIVE_INFINITY,
                    ease: [0.4, 0, 0.2, 1],
                  }
            }
          />
        </motion.div>

        {/* Truthful Connection Feedback / Stall Recovery */}
        {isStalled && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="pt-2 flex flex-col items-center gap-2.5"
          >
            <p className="text-xs text-muted-foreground">Connection is taking longer than expected.</p>
            <button
              type="button"
              onClick={onRetry}
              className="px-3.5 py-1.5 rounded-lg border border-border bg-surface hover:bg-surface-hover text-xs font-medium text-foreground transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Reload workspace
            </button>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}

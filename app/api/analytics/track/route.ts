import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient, getAuthUser } from "@/lib/supabase/server";
import { isCurrentUserAdmin } from "@/features/admin/services/admin-auth.service";
import { CONSENT_COOKIE_NAME, CONSENT_VERSION } from "@/features/privacy/types/cookie-consent.types";
import { getAnalyticsPseudonym } from "@/features/analytics/services/analytics-identity.server";
import {
  recordAnalyticsEvent,
  getAnalyticsSummary,
  getUserTelemetryInsight,
} from "@/features/analytics/services/server-analytics.service";

const eventSchema = z.object({
  id: z.string().max(80).optional(),
  type: z.enum([
    "page_view", "feature_use", "study_start", "study_complete", "session_end",
    "focus_start", "focus_complete", "syllabus_view", "chapter_open", "formula_interact",
    "notes_save", "search_query", "onboarding_step", "engagement_time", "client_error",
  ]),
  path: z.string().regex(/^\/[\w/-]*$/).max(200),
  browser: z.string().max(50).default("Unknown"),
  os: z.string().max(50).default("Unknown"),
  deviceType: z.enum(["desktop", "mobile", "tablet"]).default("desktop"),
  feature: z.string().max(100).optional(),
  sessionId: z.string().max(100).optional(),
  durationSeconds: z.number().int().min(1).max(3600).optional(),
  metadata: z.object({
    queryLength: z.number().int().min(0).max(5000).optional(),
    resultCount: z.number().int().min(0).max(5000).optional(),
  }).optional(),
});

function hasConsent(request: NextRequest) {
  const saved = request.cookies.get(CONSENT_COOKIE_NAME)?.value;
  if (!saved) return false;
  try {
    const consent = JSON.parse(saved.startsWith("{") ? saved : decodeURIComponent(saved));
    return consent?.version === CONSENT_VERSION && consent.analytics === true;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  if (!hasConsent(req)) return NextResponse.json({ ok: true, ignored: true });

  const raw = await req.text();
  const result = eventSchema.safeParse(raw.length <= 8192 ? parseEvent(raw) : null);
  if (!result.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
  const { id, path, metadata, ...event } = result.data;
  if (path.startsWith("/admin")) return NextResponse.json({ ok: true, ignored: true });

  try {
    const user = await getAuthUser();
    const userPseudonym = user ? getAnalyticsPseudonym(user.id) : undefined;
    await recordAnalyticsEvent({
      ...event,
      id: id || crypto.randomUUID(),
      path: path.replace(/\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}(?=\/|$)/gi, "/:id"),
      timestamp: new Date().toISOString(),
      userPseudonym,
      sessionId: event.sessionId ? `${event.sessionId.split("::", 1)[0]}::${userPseudonym ?? "anon"}` : undefined,
      metadata: event.type === "search_query" ? metadata : undefined,
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Analytics is temporarily unavailable" }, { status: 503 });
  }
}

function parseEvent(body: string): unknown {
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Unauthorized: Authentication required" },
      { status: 401 }
    );
  }

  const isAdmin = await isCurrentUserAdmin();
  if (!isAdmin) {
    return NextResponse.json(
      { error: "Forbidden: Administrator privileges required" },
      { status: 403 }
    );
  }

  const url = new URL(req.url);
  const range = url.searchParams.get("range") || "all"; // 'today' | '7d' | '30d' | 'all'
  const filterUserPseudonym = url.searchParams.get("userPseudonym");

  // If requesting specific user telemetry insights
  try {
    const analytics = filterUserPseudonym
      ? await getUserTelemetryInsight(filterUserPseudonym)
      : await getAnalyticsSummary(range);
    return NextResponse.json(analytics);
  } catch {
    return NextResponse.json({ error: "Analytics is temporarily unavailable" }, { status: 503 });
  }
}

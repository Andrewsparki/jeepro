import type { SupabaseClient } from "@supabase/supabase-js";

type SessionRow = {
  user_id: string;
  duration_seconds: number;
  started_at: string;
  ended_at: string;
  chapter_id: string | null;
  topic_id: string | null;
  xp_earned: number;
  activity_type: string;
};

// These errors mean the request was rejected or the transaction rolled back.
// An ambiguous network failure must be replayed through the same path.
const rpcCompatibilityErrors = new Set([
  "PGRST202", "PGRST203", "42501", "42703", "42804", "42883", "42P01",
]);

async function fallbackId(row: SessionRow) {
  const identity = [row.user_id, row.started_at, row.duration_seconds].join(":");
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(identity))).slice(0, 16);
  bytes[6] = (bytes[6] & 15) | 128;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

export async function persistStudySession(supabase: SupabaseClient, row: SessionRow): Promise<void> {
  const { error } = await supabase.rpc("end_study_session_transaction", {
    p_user_id: row.user_id,
    p_duration_seconds: row.duration_seconds,
    p_started_at: row.started_at,
    p_ended_at: row.ended_at,
    p_chapter_id: row.chapter_id,
    p_topic_id: row.topic_id,
    p_xp_earned: row.xp_earned,
    p_activity_type: row.activity_type,
  });
  if (!error) return;
  if (!rpcCompatibilityErrors.has(error.code)) throw error;

  const { data: existing, error: lookupError } = await supabase.from("study_sessions")
    .select("id").eq("user_id", row.user_id).eq("started_at", row.started_at)
    .eq("duration_seconds", row.duration_seconds).limit(1).maybeSingle();
  if (lookupError) throw lookupError;
  if (existing) return;

  const { error: insertError } = await supabase.from("study_sessions").upsert(
    { ...row, id: await fallbackId(row) },
    { onConflict: "id", ignoreDuplicates: true },
  );
  if (insertError) throw insertError;
}

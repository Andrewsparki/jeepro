import "server-only";
import { createServiceRoleClient } from "@/lib/supabase/admin";

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: string;
  retryAfterSeconds: number;
}

export async function checkAiRateLimit(userId: string): Promise<RateLimitResult | null> {
  try {
    const { data, error } = await createServiceRoleClient().rpc("check_and_increment_ai_rate_limit", {
      p_user_id: userId,
    });
    if (error || typeof data?.allowed !== "boolean") return null;
    return {
      allowed: data.allowed,
      remaining: data.remaining,
      resetAt: data.reset_at,
      retryAfterSeconds: data.retry_after_seconds,
    };
  } catch {
    return null;
  }
}

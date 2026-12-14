import "server-only";
import { createHmac } from "node:crypto";

export function getAnalyticsPseudonym(userId: string) {
  const key = process.env.ANALYTICS_PSEUDONYM_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Analytics identity is not configured.");
  return createHmac("sha256", key).update(userId).digest("hex").slice(0, 24);
}

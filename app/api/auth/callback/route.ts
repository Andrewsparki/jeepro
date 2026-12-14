import { NextResponse } from "next/server";
import { getAuthOrigin } from "@/features/auth/utils/auth-origin.server";
import { getSafeRedirectPath } from "@/features/auth/utils/auth-redirect";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const redirectOrigin = getAuthOrigin(origin);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const next = getSafeRedirectPath(searchParams.get("next"));
      return NextResponse.redirect(new URL(next, redirectOrigin));
    }
  }

  return NextResponse.redirect(new URL("/login?error=auth-callback-failed", redirectOrigin));
}

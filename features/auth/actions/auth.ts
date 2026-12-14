"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuthOrigin } from "../utils/auth-origin.server";
import { createAuthCallbackUrl, getSafeRedirectPath } from "../utils/auth-redirect";

export async function login(formData: FormData) {
  const supabase = await createClient();
  
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const nextParam = formData.get("next") as string | null;

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: error.message };
  }

  const destination = getSafeRedirectPath(nextParam, "/dashboard");
  revalidatePath("/", "layout");
  redirect(destination);
}

export async function signup(formData: FormData) {
  const supabase = await createClient();
  
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const fullName = formData.get("fullName") as string;
  const nextParam = formData.get("next") as string | null;

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  const destination = getSafeRedirectPath(nextParam);
  const origin = getAuthOrigin((await headers()).get("origin"));
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: createAuthCallbackUrl(origin, destination),
      data: {
        full_name: fullName,
      },
    }
  });

  if (error) {
    return { error: error.message };
  }

  if (!data.session) return { confirmationRequired: true };

  revalidatePath("/", "layout");
  redirect(destination);
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  
  revalidatePath("/", "layout");
  redirect("/login");
}

export async function loginWithGoogle(nextParam?: string | null) {
  const supabase = await createClient();
  const origin = getAuthOrigin((await headers()).get("origin"));
  const callbackUrl = createAuthCallbackUrl(origin, nextParam);
  
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: callbackUrl,
      scopes: 'https://www.googleapis.com/auth/calendar.events',
      queryParams: {
        access_type: 'offline',
        prompt: 'consent',
      }
    },
  });

  if (data.url) {
    redirect(data.url);
  }
  
  if (error) {
    return { error: error.message };
  }
}

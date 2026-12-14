import assert from "node:assert/strict";
import test from "node:test";
import { createAuthCallbackUrl, getSafeRedirectPath } from "../features/auth/utils/auth-redirect";

test("password recovery uses the code exchange callback on the supplied origin", () => {
  const recovery = new URL(createAuthCallbackUrl("https://jee-pro-three.vercel.app", "/reset-password"));
  assert.equal(recovery.origin, "https://jee-pro-three.vercel.app");
  assert.equal(recovery.pathname, "/api/auth/callback");
  assert.equal(recovery.searchParams.get("next"), "/reset-password");
});

test("auth completion preserves an internal destination and its query", () => {
  const destination = "/dashboard/focus?mode=stopwatch";
  assert.equal(getSafeRedirectPath(destination), destination);
  assert.equal(new URL(createAuthCallbackUrl("https://jee-pro-three.vercel.app", destination)).searchParams.get("next"), destination);
});

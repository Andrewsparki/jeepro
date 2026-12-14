/** Returns a validated same-site redirect path. */
export function getSafeRedirectPath(rawPath: string | null | undefined, fallback = '/dashboard'): string {
  if (!rawPath || typeof rawPath !== 'string') {
    return fallback;
  }

  const trimmed = rawPath.trim();

  // Must begin with a single slash and not a double slash or backslash
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\') || trimmed.startsWith('\\')) {
    return fallback;
  }

  // Detect encoded evasions like /%2f, /%5c, etc.
  try {
    const decoded = decodeURIComponent(trimmed);
    if (decoded.startsWith('//') || decoded.startsWith('/\\') || decoded.startsWith('\\')) {
      return fallback;
    }
  } catch {
    return fallback;
  }

  // Parse against trusted dummy internal origin to ensure host and protocol cannot be hijacked
  try {
    const dummyOrigin = 'https://internal.local';
    const parsed = new URL(trimmed, dummyOrigin);
    if (parsed.origin !== dummyOrigin || parsed.protocol !== 'https:') {
      return fallback;
    }
    // Return relative path + search + hash only
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

export function createAuthCallbackUrl(origin: string, next?: string | null) {
  const callback = new URL("/api/auth/callback", origin);
  callback.searchParams.set("next", getSafeRedirectPath(next));
  return callback.toString();
}

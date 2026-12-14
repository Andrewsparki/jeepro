import "server-only";
import { siteConfig } from "@/constants/site";

export function getAuthOrigin(origin: string | null) {
  const deploymentHost = process.env.VERCEL_URL;
  if (origin === siteConfig.url || (deploymentHost && origin === `https://${deploymentHost}`)) {
    return origin;
  }

  if (!process.env.VERCEL && origin) {
    const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL;
    const localOrigin = /^http:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/;
    if (localOrigin.test(origin) && (process.env.NODE_ENV === "development" || origin === configuredOrigin)) {
      return origin;
    }
  }

  return siteConfig.url;
}

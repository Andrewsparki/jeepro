const productionUrl = "https://jee-pro-three.vercel.app";

function getSiteUrl() {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (configuredUrl) {
    const url = new URL(configuredUrl);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (process.env.NODE_ENV !== "production" || !local) return url.origin;
  }

  return process.env.NODE_ENV === "production" ? productionUrl : "http://localhost:3000";
}

export const siteConfig = {
  name: "JEE Pro",
  description:
    "The most premium JEE preparation platform. Master Physics, Chemistry, and Mathematics with adaptive learning, real-time analytics, and AI-powered insights.",
  url: getSiteUrl(),
  ogImage: "/opengraph-image",
  creator: "@jeepro",
  links: {
    twitter: "https://twitter.com/jeepro",
    github: "https://github.com/jeepro",
  },
} as const;

export type SiteConfig = typeof siteConfig;

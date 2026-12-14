import type { Metadata } from "next";
import { siteConfig } from "@/constants/site";

export function constructMetadata({
  title,
  description,
  path,
  image,
  noIndex = false,
}: {
  title?: string;
  description?: string;
  path?: string;
  image?: string;
  noIndex?: boolean;
} = {}): Metadata {
  return {
    title: title ? `${title} — ${siteConfig.name}` : siteConfig.name,
    description: description || siteConfig.description,
    ...(path && { alternates: { canonical: path } }),
    openGraph: {
      title: title || siteConfig.name,
      description: description || siteConfig.description,
      url: new URL(path || "/", siteConfig.url),
      siteName: siteConfig.name,
      images: [
        {
          url: image || siteConfig.ogImage,
          width: 1200,
          height: 630,
          alt: siteConfig.name,
        },
      ],
      locale: "en_IN",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: title || siteConfig.name,
      description: description || siteConfig.description,
      images: [image || siteConfig.ogImage],
      creator: siteConfig.creator,
    },
    icons: {
      icon: "/favicon.ico",
    },
    metadataBase: new URL(siteConfig.url),
    ...(noIndex && {
      robots: {
        index: false,
        follow: false,
      },
    }),
  };
}

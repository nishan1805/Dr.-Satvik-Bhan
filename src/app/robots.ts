import type { MetadataRoute } from "next";
import { readPublicEnv } from "@/lib/env";

/** Allows crawlers on public routes and points them at the sitemap. */
export default function robots(): MetadataRoute.Robots {
  const url = readPublicEnv().NEXT_PUBLIC_SITE_URL;
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard", "/api"] },
    sitemap: `${url}/sitemap.xml`,
  };
}

import type { MetadataRoute } from "next";
import { readPublicEnv } from "@/lib/env";

/** Sitemap containing the public routes of the website. */
export default function sitemap(): MetadataRoute.Sitemap {
  const url = readPublicEnv().NEXT_PUBLIC_SITE_URL;
  return [{ url, lastModified: new Date(), changeFrequency: "monthly", priority: 1 }];
}

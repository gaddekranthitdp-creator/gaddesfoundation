import type { MetadataRoute } from "next";
import { getSite } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const base = getSite().brand.siteUrl.replace(/\/+$/, "");
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: `${base}/sitemap.xml`,
  };
}

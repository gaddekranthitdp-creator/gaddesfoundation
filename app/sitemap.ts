import type { MetadataRoute } from "next";
import { getSite } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const site = getSite();
  const base = site.brand.siteUrl.replace(/\/+$/, "");

  const staticRoutes = [
    "",
    "/about",
    "/what-we-do",
    "/donate",
    "/contact",
    "/privacy",
    "/terms",
  ].map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date(),
  }));

  const focusRoutes = site.focusAreas.map((a) => ({
    url: `${base}/what-we-do/${a.slug}`,
    lastModified: new Date(),
  }));

  return [...staticRoutes, ...focusRoutes];
}

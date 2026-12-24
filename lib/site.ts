import siteData from "@/content/site.json";

export type SiteConfig = typeof siteData;

export function getSite(): SiteConfig {
  return siteData;
}

export function getAdminLoginUrl(): string {
  return "/login";
}

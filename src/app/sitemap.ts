import type { MetadataRoute } from "next";
import { catalog, getArticles } from "@/lib/data";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const [{ products }, articles] = await Promise.all([
    catalog(),
    getArticles(),
  ]);
  return [
    "",
    "/shop",
    "/our-story",
    "/learn",
    "/contact",
    ...products.map((p) => "/shop/" + p.slug),
    ...articles.map((a) => "/learn/" + a.slug),
  ].map((path) => ({
    url: site + path,
    changeFrequency: "weekly",
    priority: path === "" ? 1 : path === "/shop" ? 0.9 : 0.7,
  }));
}

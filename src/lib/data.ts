import "server-only";
import { cache } from "react";
import { supabase, configured } from "./supabase/server";
import { demoProducts, categories, articles, announcement } from "./catalog";
import type { Product, Category, Article, Review } from "./types";
export const catalog = cache(async function catalog(): Promise<{
  products: Product[];
  categories: Category[];
  demo: boolean;
}> {
  if (!configured()) return { products: demoProducts, categories, demo: true };
  const db = (await supabase())!;
  const [p, c, s, r] = await Promise.all([
    db
      .from("products")
      .select("*")
      .eq("visible", true)
      .order("created_at", { ascending: false }),
    db.from("categories").select("*").eq("visible", true).order("position"),
    db.from("product_popularity").select("*"),
    db.from("reviews").select("product_id,rating").eq("approved", true),
  ]);
  if (p.error || c.error || s.error || r.error)
    throw new Error("We could not load the garden. Please try again shortly.");
  return {
    products: p.data.map((p) => {
      const reviews = r.data.filter((r) => r.product_id === p.id);
      return {
        ...p,
        sales_count:
          s.data.find((s) => s.product_id === p.id)?.sales_count || 0,
        review_count: reviews.length,
        rating: reviews.length
          ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
          : undefined,
      };
    }) as Product[],
    categories: c.data as Category[],
    demo: process.env.HERBIE_CATALOG_MODE !== "live",
  };
});
export async function getArticles(): Promise<Article[]> {
  if (!configured()) return articles;
  const db = (await supabase())!;
  const { data, error } = await db
    .from("articles")
    .select("*")
    .eq("published", true)
    .order("created_at", { ascending: false });
  if (error) throw new Error("The growing journal is temporarily unavailable.");
  return data as Article[];
}
export async function getAnnouncement() {
  if (!configured()) return announcement;
  const db = (await supabase())!;
  const { data } = await db
    .from("site_content")
    .select("value")
    .eq("key", "announcement")
    .maybeSingle();
  return data?.value || announcement;
}
export async function getContent(): Promise<Record<string, string>> {
  if (!configured()) return {};
  const db = (await supabase())!;
  const { data, error } = await db.from("site_content").select("key,value");
  if (error) throw new Error("Store content could not be loaded.");
  return Object.fromEntries(data.map((c) => [c.key, c.value]));
}
export async function getReviews(productId: string): Promise<Review[]> {
  if (!configured()) return [];
  const db = (await supabase())!;
  const { data, error } = await db
    .from("reviews")
    .select("rating,body,display_name,created_at")
    .eq("product_id", productId)
    .eq("approved", true)
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) throw new Error("Reviews could not be loaded.");
  return data;
}

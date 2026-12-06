import { writeFileSync } from "node:fs";
import {
  demoProducts,
  categories,
  articles,
  announcement,
} from "../src/lib/catalog";
const quote = (s: string) => `'${s.replaceAll("'", "''")}'`;
const value = (v: unknown): string =>
  v === null
    ? "null"
    : typeof v === "boolean"
      ? String(v)
      : typeof v === "number"
        ? String(v)
        : Array.isArray(v)
          ? `ARRAY[${v.map((s) => quote(String(s))).join(",")}]::text[]`
          : quote(String(v));
function insert(table: string, rows: Record<string, unknown>[]) {
  return rows
    .map(
      (row) =>
        `insert into public.${table} (${Object.keys(row).join(",")}) values (${Object.values(row).map(value).join(",")}) on conflict do nothing;`,
    )
    .join("\n");
}
writeFileSync(
  "supabase/seed.sql",
  "-- Configurable development catalogue. Not live stock, verified photography, or commercial offers.\n" +
    insert(
      "categories",
      categories.map((c, i) => ({ ...c, position: i })),
    ) +
    "\n" +
    insert("products", demoProducts) +
    "\n" +
    insert("articles", articles) +
    "\n" +
    insert("site_content", [{ key: "announcement", value: announcement }]) +
    "\n",
);
console.log("Generated development seed SQL.");

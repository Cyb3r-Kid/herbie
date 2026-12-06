import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import {
  adminUser,
  configured,
  currentUser,
  supabase,
} from "@/lib/supabase/server";
import { Admin, type AdminData } from "@/components/admin";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "The Store Room",
  robots: { index: false, follow: false },
};
export default async function AdminPage({
  params,
  searchParams,
}: {
  params: Promise<{ section?: string[] }>;
  searchParams: Promise<{ page?: string }>;
}) {
  if (!configured())
    return (
      <div className="setup-page">
        <p className="eyebrow">THE HERBIE STORE ROOM</p>
        <h1>
          Putting down <em>roots.</em>
        </h1>
        <p>
          Admin access awaits Supabase configuration. Apply the SQL migrations,
          create a confirmed customer account, then assign its user ID in{" "}
          <code>admin_roles</code> through the Supabase SQL editor.
        </p>
        <p>
          Admin permissions are checked on the server for this page and for
          every management request.
        </p>
        <Link className="button" href="/">
          Back to HERBIE
        </Link>
      </div>
    );
  if (!(await currentUser())) redirect("/login");
  if (!(await adminUser())) notFound();
  const parts = (await params).section || [],
    section = parts[0] || "overview";
  if (
    parts.length > 1 ||
    ![
      "overview",
      "products",
      "categories",
      "orders",
      "customers",
      "articles",
      "content",
      "inventory",
    ].includes(section)
  )
    notFound();
  const page = Math.max(
      1,
      Math.min(10000, Math.floor(Number((await searchParams).page)) || 1),
    ),
    from = (page - 1) * 20,
    to = from + 19,
    db = (await supabase())!;
  const data: AdminData = { count: 0 };
  const check = (r: { error: unknown }) => {
    if (r.error) throw Error("The store room could not load its records.");
  };
  if (section === "overview") {
    const results = await Promise.all([
      db.rpc("dashboard_stats"),
      db.from("products").select("*").lt("stock", 5).order("stock").limit(20),
      db
        .from("orders")
        .select("*,order_items(*)")
        .order("created_at", { ascending: false })
        .limit(5),
    ]);
    results.forEach(check);
    data.metrics = results[0].data;
    data.lowStock = results[1].data || [];
    data.orders = results[2].data || [];
  } else if (section === "products" || section === "inventory") {
    const [p, c] = await Promise.all([
      db
        .from("products")
        .select("*", { count: "exact" })
        .order("name")
        .range(from, to),
      db.from("categories").select("*").order("position"),
    ]);
    check(p);
    check(c);
    data.products = p.data || [];
    data.categories = c.data || [];
    data.count = p.count || 0;
    if (section === "inventory") {
      const i = await db
        .from("inventory_events")
        .select("*")
        .order("created_at", { ascending: false })
        .range(from, to);
      check(i);
      data.inventory = i.data || [];
    }
  } else if (section === "categories") {
    const c = await db
      .from("categories")
      .select("*", { count: "exact" })
      .order("position")
      .range(from, to);
    check(c);
    data.categories = c.data || [];
    data.count = c.count || 0;
  } else if (section === "articles") {
    const a = await db
      .from("articles")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to);
    check(a);
    data.articles = a.data || [];
    data.count = a.count || 0;
  } else if (section === "orders") {
    const o = await db
      .from("orders")
      .select("*,order_items(*)", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to);
    check(o);
    data.orders = o.data || [];
    data.count = o.count || 0;
  } else if (section === "customers") {
    const c = await db
      .from("profiles")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to);
    check(c);
    data.count = c.count || 0;
    const ids = c.data?.map((c) => c.id) || [];
    const o = ids.length
      ? await db
          .from("orders")
          .select("*,order_items(*)")
          .in("user_id", ids)
          .order("created_at", { ascending: false })
          .limit(200)
      : { data: [], error: null };
    check(o);
    data.customers = (c.data || []).map((c) => ({
      ...c,
      orders: o.data?.filter((o) => o.user_id === c.id),
    }));
  } else if (section === "content") {
    const c = await db
      .from("site_content")
      .select("*", { count: "exact" })
      .order("key")
      .range(from, to);
    check(c);
    data.content = c.data || [];
    data.count = c.count || 0;
  }
  return <Admin section={section} data={data} page={page} />;
}

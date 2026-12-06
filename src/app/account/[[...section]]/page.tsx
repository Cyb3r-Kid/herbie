import { redirect, notFound } from "next/navigation";
import { supabase, currentUser } from "@/lib/supabase/server";
import { Account, OrderCard } from "@/components/account";
import type { Order } from "@/lib/types";
import Link from "next/link";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Your Little HERBIE Corner",
  robots: { index: false, follow: false },
};
export default async function AccountPage({
  params,
  searchParams,
}: {
  params: Promise<{ section?: string[] }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const db = (await supabase())!,
    parts = (await params).section || [],
    section = parts[0] || "overview";
  if (
    !["overview", "profile", "orders", "addresses", "settings"].includes(
      section,
    )
  )
    notFound();
  if (parts.length > 1) {
    if (
      section !== "orders" ||
      parts.length !== 2 ||
      !/^[a-f0-9-]{36}$/i.test(parts[1])
    )
      notFound();
    const { data, error } = await db
      .from("orders")
      .select("*,order_items(*)")
      .eq("id", parts[1])
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) throw Error("We could not load this order.");
    if (!data) notFound();
    return (
      <div className="container standard-page">
        <Link className="text-link" href="/account/orders">
          Back to your orders
        </Link>
        <h1 style={{ marginTop: 30 }}>
          Your growing <em>beginning.</em>
        </h1>
        <OrderCard order={data as Order} detail />
      </div>
    );
  }
  const page = Math.max(1, Math.floor(Number((await searchParams).page) || 1));
  const [p, o, a, active] = await Promise.all([
    db.from("profiles").select("*").eq("id", user.id).single(),
    db
      .from("orders")
      .select("*,order_items(*)", { count: "exact" })
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .range(
        section === "orders" ? (page - 1) * 20 : 0,
        section === "orders" ? page * 20 - 1 : 2,
      ),
    db
      .from("addresses")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    db
      .from("orders")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
      .in("status", ["shipped", "out_for_delivery"]),
  ]);
  if (p.error || o.error || a.error || active.error)
    throw Error("We could not load your account. Please try again.");
  return (
    <Account
      totalOrders={o.count || 0}
      activeOrders={active.count || 0}
      page={page}
      section={section}
      name={p.data?.full_name || ""}
      email={user.email || ""}
      profile={p.data}
      orders={o.data as Order[]}
      addresses={a.data || []}
    />
  );
}

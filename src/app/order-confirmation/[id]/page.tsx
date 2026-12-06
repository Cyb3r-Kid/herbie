import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { Sprout } from "lucide-react";
import { supabase, currentUser } from "@/lib/supabase/server";
import { OrderCard } from "@/components/account";
import type { Order } from "@/lib/types";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Your Growing Beginning",
  robots: { index: false, follow: false },
};
export default async function Confirmation({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const { id } = await params;
  if (!/^[a-f0-9-]{36}$/i.test(id)) notFound();
  const db = (await supabase())!;
  const { data, error } = await db
    .from("orders")
    .select("*,order_items(*)")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw Error("We could not load your order.");
  if (!data) notFound();
  return (
    <div className="container standard-page">
      <div className="center">
        <Sprout size={45} color="#688028" />
        <p className="eyebrow">YOUR LITTLE GROWING JOURNEY</p>
        <h1>
          {data.payment_status === "paid" ? (
            <>
              Something good
              <br />
              is <em>taking root.</em>
            </>
          ) : data.status === "cancelled" ||
            data.payment_status === "refunded" ? (
            <>
              Your growing journey
              <br />
              <em>is paused.</em>
            </>
          ) : (
            <>
              Your fresh start
              <br />
              is <em>awaiting confirmation.</em>
            </>
          )}
        </h1>
        <p className="muted">
          {data.payment_status === "paid"
            ? "Payment confirmed. You can follow your order in your account."
            : data.payment_status === "refunded"
              ? "Your refund has been verified as processed by the payment provider."
              : data.status === "cancelled"
                ? "This order was cancelled. See its payment status below for any refund still required."
                : "Payment has not been confirmed. Check your account shortly; contact the store if you were charged."}
        </p>
      </div>
      <OrderCard order={data as Order} detail />
      <Link className="button" href="/account/orders">
        Visit your orders
      </Link>
    </div>
  );
}

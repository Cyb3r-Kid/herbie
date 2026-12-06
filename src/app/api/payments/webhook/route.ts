import { service } from "@/lib/supabase/server";
import { validSignature, razorpay, type RazorpayPayment } from "@/lib/payments";
import { json, failure, HttpError } from "@/lib/http";
import { reconcileRefund } from "@/lib/reconciliation";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret) throw new HttpError(503, "Webhook is not configured.");
    const raw = await request.text();
    if (raw.length > 100000) throw new HttpError(413, "Payload too large.");
    if (
      !validSignature(
        raw,
        request.headers.get("x-razorpay-signature") || "",
        secret,
      )
    )
      throw new HttpError(400, "Invalid webhook signature.");
    const event = JSON.parse(raw);
    if (
      ["refund.created", "refund.processed", "refund.failed"].includes(
        event.event,
      )
    ) {
      const id = event.payload?.refund?.entity?.id;
      if (typeof id !== "string")
        throw new HttpError(400, "Refund entity missing.");
      await reconcileRefund(id);
      return json({ received: true });
    }
    if (
      !["payment.captured", "order.paid", "payment.failed"].includes(
        event.event,
      )
    )
      return json({ received: true });
    const entity = event.payload?.payment?.entity;
    if (!entity?.id || !/^pay_[A-Za-z0-9]+$/.test(entity.id))
      throw new HttpError(400, "Payment entity missing.");
    const payment = await razorpay<RazorpayPayment>(`payments/${entity.id}`);
    const db = service();
    const { data: order, error } = await db
      .from("orders")
      .select("*")
      .eq("razorpay_order_id", payment.order_id)
      .maybeSingle();
    if (error) throw error;
    if (!order)
      throw new HttpError(409, "Order linkage pending; retry webhook.");
    if (payment.amount !== order.total || payment.currency !== "INR")
      throw new HttpError(400, "Amount mismatch.");
    if (payment.status === "captured" && payment.captured) {
      const { error } = await db.rpc("confirm_payment", {
        p_order_id: order.id,
        p_provider_order: payment.order_id,
        p_payment_id: payment.id,
        p_amount: payment.amount,
        p_currency: payment.currency,
      });
      if (error) throw error;
    } else if (
      event.event === "payment.failed" &&
      payment.status === "failed"
    ) {
      const { error } = await db.from("payments").upsert(
        {
          order_id: order.id,
          provider_payment_id: payment.id,
          provider_order_id: payment.order_id,
          amount: payment.amount,
          currency: payment.currency,
          status: "failed",
        },
        { onConflict: "provider_payment_id", ignoreDuplicates: true },
      );
      if (error)
        throw error; /* A failed attempt does not close an order: another payment may succeed. */
    }
    return json({ received: true });
  } catch (e) {
    return failure(e);
  }
}

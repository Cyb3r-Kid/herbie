import "server-only";
import { service } from "./supabase/server";
import { razorpay, type RazorpayPayment } from "./payments";
import { refundSchema, validateRefund } from "./refund-validation";
import { HttpError } from "./http";

export async function reconcileRefund(
  refundId: string,
  expectedOrderId?: string,
) {
  if (!/^rfnd_[A-Za-z0-9]+$/.test(refundId))
    throw new HttpError(400, "Invalid refund reference.");
  const refund = refundSchema.parse(await razorpay(`refunds/${refundId}`));
  if (refund.id !== refundId)
    throw new HttpError(409, "Refund reference mismatch.");
  const payment = await razorpay<RazorpayPayment>(
    `payments/${refund.payment_id}`,
  );
  const db = service();
  const { data: order, error } = await db
    .from("orders")
    .select("*")
    .eq("razorpay_payment_id", refund.payment_id)
    .maybeSingle();
  if (error) throw error;
  if (!order || (expectedOrderId && expectedOrderId !== order.id))
    throw new HttpError(
      409,
      "Refund order linkage is pending or does not match.",
    );
  validateRefund(refund, payment, order);
  const { data, error: saveError } = await db.rpc("record_refund", {
    p_order_id: order.id,
    p_refund_id: refund.id,
    p_payment_id: payment.id,
    p_amount: refund.amount,
    p_currency: refund.currency,
    p_status: refund.status,
  });
  if (saveError) throw saveError;
  return data as { processed: number; total: number; complete: boolean };
}

export async function reconcileOrderRefunds(orderId: string) {
  const { data: order, error } = await service()
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .single();
  if (error || !order) throw new HttpError(404, "Order not found.");
  if (!order.razorpay_payment_id)
    throw new HttpError(409, "This order has no confirmed payment to refund.");
  let processed = 0,
    complete = false,
    skip = 0;
  // Pagination prevents missing a refund when multiple attempts or partial refunds exist.
  for (;;) {
    const list = await razorpay<{ items: unknown[] }>(
      `payments/${order.razorpay_payment_id}/refunds?count=100&skip=${skip}`,
    );
    for (const item of list.items) {
      const refund = refundSchema.parse(item);
      const result = await reconcileRefund(refund.id, orderId);
      processed = result.processed;
      complete = result.complete;
    }
    if (list.items.length < 100) break;
    skip += 100;
    if (skip >= 1000)
      throw new HttpError(409, "This refund history needs operator review.");
  }
  return { processed, complete };
}

export async function reconcileOrderPayment(
  orderId: string,
  providerOrderId?: string,
) {
  const db = service();
  const { data: order, error } = await db
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .single();
  if (error || !order) throw new HttpError(404, "Order not found.");
  const providerId = order.razorpay_order_id || providerOrderId;
  if (!providerId || !/^order_[A-Za-z0-9]+$/.test(providerId))
    throw new HttpError(
      400,
      "Enter the actual Razorpay order reference from the merchant dashboard.",
    );
  if (
    order.razorpay_order_id &&
    providerOrderId &&
    order.razorpay_order_id !== providerOrderId
  )
    throw new HttpError(409, "A different provider order is already linked.");
  const remote = await razorpay<{
    id: string;
    receipt: string;
    amount: number;
    currency: string;
  }>(`orders/${providerId}`);
  if (
    remote.id !== providerId ||
    remote.receipt !== order.id ||
    remote.amount !== order.total ||
    remote.currency !== "INR"
  )
    throw new HttpError(
      409,
      "The provider order does not match the stored receipt, amount and currency.",
    );
  if (!order.razorpay_order_id) {
    if (order.status === "cancelled" || order.reservation_released)
      throw new HttpError(
        409,
        "A cancelled reservation needs operator review.",
      );
    const { data: linked, error: linkError } = await db
      .from("orders")
      .update({ razorpay_order_id: providerId, payment_setup_status: "ready" })
      .eq("id", order.id)
      .is("razorpay_order_id", null)
      .select("id")
      .maybeSingle();
    if (linkError) throw linkError;
    if (!linked)
      throw new HttpError(
        409,
        "Order linkage changed. Refresh before reconciling again.",
      );
  }
  const list = await razorpay<{ items: RazorpayPayment[] }>(
    `orders/${providerId}/payments`,
  );
  const captured = list.items.filter(
    (p) => p.captured && ["captured", "refunded"].includes(p.status),
  );
  if (captured.length > 1)
    throw new HttpError(
      409,
      "Multiple captured payments require operator review.",
    );
  if (!captured.length) return { confirmed: false };
  const payment = await razorpay<RazorpayPayment>(`payments/${captured[0].id}`);
  if (
    !payment.captured ||
    !["captured", "refunded"].includes(payment.status) ||
    payment.order_id !== providerId ||
    payment.amount !== order.total ||
    payment.currency !== "INR"
  )
    throw new HttpError(409, "Captured payment does not match this order.");
  const { error: confirmError } = await db.rpc("confirm_payment", {
    p_order_id: order.id,
    p_provider_order: providerId,
    p_payment_id: payment.id,
    p_amount: payment.amount,
    p_currency: payment.currency,
  });
  if (confirmError) throw confirmError;
  if (payment.status === "refunded") await reconcileOrderRefunds(order.id);
  return { confirmed: true };
}

import { z } from "zod";
export const refundSchema = z.object({
  id: z.string().regex(/^rfnd_[A-Za-z0-9]+$/),
  payment_id: z.string().regex(/^pay_[A-Za-z0-9]+$/),
  amount: z.number().int().positive(),
  currency: z.literal("INR"),
  status: z.enum(["pending", "processed", "failed"]),
});
export type ProviderRefund = z.infer<typeof refundSchema>;
export function validateRefund(
  refund: ProviderRefund,
  payment: {
    id: string;
    order_id: string;
    amount: number;
    currency: string;
    captured: boolean;
    status: string;
  },
  order: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    total: number;
  },
) {
  if (
    refund.payment_id !== payment.id ||
    payment.id !== order.razorpay_payment_id ||
    payment.order_id !== order.razorpay_order_id ||
    payment.amount !== order.total ||
    payment.currency !== "INR" ||
    !payment.captured ||
    !["captured", "refunded"].includes(payment.status) ||
    refund.amount > payment.amount
  )
    throw new Error("Refund does not match the captured order payment.");
}

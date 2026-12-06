import "server-only";
import { canTakePayments } from "./configuration";
export { validSignature } from "./signature";
export const paymentsConfigured = () => canTakePayments(process.env);
export async function razorpay<T>(path: string, body?: unknown): Promise<T> {
  const r = await fetch(`https://api.razorpay.com/v1/${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Basic ${Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok)
    throw new Error(
      "Payment provider could not complete the request. Please try again or contact support.",
    );
  return (await r.json()) as T;
}
export type RazorpayPayment = {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
  captured: boolean;
};

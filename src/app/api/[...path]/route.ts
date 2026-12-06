import { z } from "zod";
import {
  supabase,
  service,
  currentUser,
  configured,
} from "@/lib/supabase/server";
import { addressSchema, checkoutSchema, emailSchema } from "@/lib/validation";
import {
  json,
  failure,
  body,
  sameOrigin,
  HttpError,
  rateLimit,
} from "@/lib/http";
import {
  paymentsConfigured,
  razorpay,
  validSignature,
  type RazorpayPayment,
} from "@/lib/payments";
export const runtime = "nodejs";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  try {
    const path = (await params).path.join("/");
    const db = await supabase();
    const user = await currentUser();
    if (path === "status")
      return json({
        database: configured(),
        payments: paymentsConfigured(),
        testMode: process.env.RAZORPAY_KEY_ID?.startsWith("rzp_test_") || false,
      });
    if (!db || !user) throw new HttpError(401, "Please sign in to continue.");
    if (path === "wishlist") {
      const { data: w, error: we } = await db
        .from("wishlists")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();
      if (we) throw we;
      if (!w) return json({ ids: [] });
      const { data, error } = await db
        .from("wishlist_items")
        .select("product_id")
        .eq("wishlist_id", w.id);
      if (error) throw error;
      return json({ ids: data.map((i) => i.product_id) });
    }
    if (path === "addresses") {
      const { data, error } = await db
        .from("addresses")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return json({ addresses: data });
    }
    throw new HttpError(404, "Not found.");
  } catch (e) {
    return failure(e);
  }
}
export async function POST(
  request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  try {
    sameOrigin(request);
    const path = (await params).path.join("/");
    if (!configured())
      throw new HttpError(
        503,
        "The store is being connected. This feature will be available once Supabase is configured.",
      );
    const data = await body(request);
    const db = (await supabase())!;
    if (path.startsWith("auth/")) {
      const action = path.split("/")[1];
      const origin = new URL(process.env.NEXT_PUBLIC_SITE_URL || request.url)
        .origin;
      if (action === "logout") {
        const { error } = await db.auth.signOut();
        if (error) throw error;
        return json({ message: "Signed out." });
      }
      if (action === "reset") {
        const user = await currentUser();
        if (!user)
          throw new HttpError(401, "Open your password reset link first.");
        const { password } = z
          .object({ password: z.string().min(12).max(128) })
          .parse(data);
        const { error } = await db.auth.updateUser({ password });
        if (error) throw new HttpError(400, error.message);
        return json({ message: "Your password is updated." });
      }
      const input = z
        .object({
          email: z.email().max(254),
          password: z
            .string()
            .min(12, "Use at least 12 characters.")
            .max(128)
            .optional(),
          name: z.string().trim().min(2).max(100).optional(),
        })
        .parse(data);
      // Supabase enforces auth endpoint rate limits and CAPTCHA when configured.
      if (action === "login") {
        if (!input.password) throw new HttpError(400, "Enter your password.");
        const { error } = await db.auth.signInWithPassword({
          email: input.email,
          password: input.password,
        });
        if (error)
          throw new HttpError(
            400,
            "We could not sign you in. Check your details and confirm your email.",
          );
        return json({ message: "Welcome back." });
      }
      if (action === "register") {
        if (!input.password || !input.name)
          throw new HttpError(400, "Enter your name and password.");
        const { error } = await db.auth.signUp({
          email: input.email,
          password: input.password,
          options: {
            data: { full_name: input.name },
            emailRedirectTo: `${origin}/auth/callback`,
          },
        });
        if (error) throw new HttpError(400, error.message);
        return json({
          message:
            "Check your inbox for the next step. If this email is eligible, a confirmation link will arrive shortly.",
        });
      }
      if (action === "forgot") {
        const { error } = await db.auth.resetPasswordForEmail(input.email, {
          redirectTo: `${origin}/auth/callback?next=/account/reset-password`,
        });
        if (error)
          throw new HttpError(
            400,
            "Could not request a reset link. Please try again later.",
          );
        return json({
          message:
            "If there’s an account with that email, a reset link is on its way.",
        });
      }
      throw new HttpError(404, "Not found.");
    }
    if (path === "newsletter") {
      const { email } = emailSchema.parse(data);
      const normalized = email.trim().toLowerCase();
      await rateLimit("newsletter:" + normalized, 3, 3600);
      const { error } = await service()
        .from("newsletter_subscribers")
        .upsert(
          { email: normalized },
          { onConflict: "email", ignoreDuplicates: true },
        );
      if (error) throw error;
      return json({
        message:
          "You’re on the list. A little growing goodness is coming your way.",
      });
    }
    const user = await currentUser();
    if (!user) throw new HttpError(401, "Please sign in to continue.");
    if (path === "wishlist") {
      const input = z
        .object({ productId: z.string().min(1).max(100), add: z.boolean() })
        .parse(data);
      const { data: w, error: we } = await db
        .from("wishlists")
        .upsert({ user_id: user.id }, { onConflict: "user_id" })
        .select("id")
        .single();
      if (we) throw we;
      const { error } = input.add
        ? await db
            .from("wishlist_items")
            .upsert({ wishlist_id: w.id, product_id: input.productId })
        : await db
            .from("wishlist_items")
            .delete()
            .eq("wishlist_id", w.id)
            .eq("product_id", input.productId);
      if (error) throw error;
      return json({ message: "Wishlist saved." });
    }
    if (path === "profile") {
      const input = z
        .object({
          full_name: z.string().trim().min(2).max(100),
          phone: z.string().regex(/^$|^[6-9]\d{9}$/),
        })
        .parse(data);
      const { error } = await db
        .from("profiles")
        .update(input)
        .eq("id", user.id);
      if (error) throw error;
      return json({ message: "Your details are saved." });
    }
    if (path === "addresses") {
      const input = addressSchema.parse(data);
      const { error } = await db
        .from("addresses")
        .insert({ ...input, user_id: user.id });
      if (error) throw error;
      return json({ message: "Your address is saved." });
    }
    if (path === "addresses/delete") {
      const { id } = z.object({ id: z.uuid() }).parse(data);
      const { error } = await db
        .from("addresses")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);
      if (error) throw error;
      return json({ message: "Address removed." });
    }
    if (path === "checkout") {
      const input = checkoutSchema.parse(data);
      if (!paymentsConfigured())
        throw new HttpError(
          503,
          "Payments are awaiting Razorpay configuration. No charge has been made.",
        );
      if (!user.email_confirmed_at)
        throw new HttpError(
          403,
          "Please confirm your email before placing an order.",
        );
      await rateLimit("checkout:" + user.id, 10, 300);
      const admin = service();
      const { data: order, error } = await admin.rpc("create_checkout", {
        p_user_id: user.id,
        p_key: input.idempotencyKey,
        p_items: input.items,
        p_address: input.address,
      });
      if (error)
        throw new HttpError(
          409,
          error.message.includes("stock") || error.message.includes("available")
            ? error.message
            : "Your bag could not be reserved. Please refresh and try again.",
        );
      if (["refund_required", "refunded"].includes(order.payment_status))
        return json(
          {
            error:
              "This order has entered the refund workflow. Continue again to start a new purchase.",
            restartCheckout: true,
          },
          409,
        );
      if (order.payment_status === "paid")
        return json({ confirmed: true, orderId: order.id });
      if (order.status === "cancelled")
        return json(
          {
            error:
              "This checkout expired or was cancelled. Your details are saved; continue again to start a new checkout.",
            restartCheckout: true,
          },
          409,
        );
      const { data: items, error: itemsError } = await admin
        .from("order_items")
        .select("product_id,name,image,price,quantity")
        .eq("order_id", order.id);
      if (itemsError) throw itemsError;
      const quote = {
        subtotal: order.subtotal,
        shipping: order.shipping,
        items,
      };
      if (order.razorpay_order_id)
        return json({
          key: process.env.RAZORPAY_KEY_ID,
          providerOrderId: order.razorpay_order_id,
          orderId: order.id,
          amount: order.total,
          ...quote,
          address: order.address,
          testMode: process.env.RAZORPAY_KEY_ID?.startsWith("rzp_test_"),
        });
      const { data: claimed, error: claimError } = await admin
        .from("orders")
        .update({ payment_setup_status: "creating" })
        .eq("id", order.id)
        .eq("payment_setup_status", "idle")
        .select("id")
        .maybeSingle();
      if (claimError) throw claimError;
      if (!claimed)
        throw new HttpError(
          409,
          "This payment is being prepared or needs reconciliation. Please check your orders before retrying.",
        );
      try {
        const remote = await razorpay<{
          id: string;
          amount: number;
          currency: string;
        }>("orders", {
          amount: order.total,
          currency: "INR",
          receipt: order.id,
          notes: { herbie_order_id: order.id },
        });
        if (remote.amount !== order.total || remote.currency !== "INR")
          throw new Error("Payment amount mismatch");
        const { error: saveError } = await admin
          .from("orders")
          .update({
            razorpay_order_id: remote.id,
            payment_setup_status: "ready",
          })
          .eq("id", order.id);
        if (saveError) throw saveError;
        return json({
          key: process.env.RAZORPAY_KEY_ID,
          providerOrderId: remote.id,
          orderId: order.id,
          amount: order.total,
          address: order.address,
          ...quote,
          testMode: process.env.RAZORPAY_KEY_ID?.startsWith("rzp_test_"),
        });
      } catch (error) {
        await admin
          .from("orders")
          .update({ payment_setup_status: "reconcile" })
          .eq("id", order.id);
        throw error;
      }
    }
    if (path === "payments/verify") {
      const input = z
        .object({
          orderId: z.uuid(),
          razorpay_order_id: z.string().regex(/^order_[A-Za-z0-9]+$/),
          razorpay_payment_id: z.string().regex(/^pay_[A-Za-z0-9]+$/),
          razorpay_signature: z.string().length(64),
        })
        .parse(data);
      if (!paymentsConfigured())
        throw new HttpError(503, "Payments are not configured.");
      await rateLimit("verify:" + user.id, 20, 300);
      const admin = service();
      const { data: order, error } = await admin
        .from("orders")
        .select("*")
        .eq("id", input.orderId)
        .eq("user_id", user.id)
        .single();
      if (error || !order) throw new HttpError(404, "Order not found.");
      if (
        order.razorpay_order_id !== input.razorpay_order_id ||
        !validSignature(
          `${order.razorpay_order_id}|${input.razorpay_payment_id}`,
          input.razorpay_signature,
          process.env.RAZORPAY_KEY_SECRET!,
        )
      )
        throw new HttpError(
          400,
          "Payment verification failed. Please check your orders or contact support.",
        );
      const payment = await razorpay<RazorpayPayment>(
        `payments/${input.razorpay_payment_id}`,
      );
      if (payment.status !== "captured" || !payment.captured)
        throw new HttpError(
          409,
          "Your payment is awaiting confirmation. Please check your orders shortly.",
        );
      if (
        payment.order_id !== order.razorpay_order_id ||
        payment.amount !== order.total ||
        payment.currency !== "INR"
      )
        throw new HttpError(400, "Payment details do not match this order.");
      const { error: confirmError } = await admin.rpc("confirm_payment", {
        p_order_id: order.id,
        p_provider_order: payment.order_id,
        p_payment_id: payment.id,
        p_amount: payment.amount,
        p_currency: payment.currency,
      });
      if (confirmError) throw confirmError;
      return json({ message: "Payment confirmed.", orderId: order.id });
    }
    throw new HttpError(404, "Not found.");
  } catch (e) {
    return failure(e);
  }
}

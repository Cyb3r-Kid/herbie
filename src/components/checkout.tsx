"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { LockKeyhole, CreditCard, ShoppingBag } from "lucide-react";
import { useStore, useStoreReady } from "./store-provider";
import { money, shippingFor } from "@/lib/catalog";
import {
  addressSchema,
  states,
  checkoutQuoteSchema,
  type CheckoutQuote,
} from "@/lib/validation";
import type { Address } from "@/lib/types";
type PaymentResult = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};
type PaymentOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: { name: string; email: string; contact: string };
  theme: { color: string };
  handler: (r: PaymentResult) => void;
  modal: { ondismiss: () => void };
};
declare global {
  interface Window {
    Razorpay?: new (options: PaymentOptions) => {
      open: () => void;
      on: (event: string, handler: () => void) => void;
    };
  }
}
async function loadRazorpay() {
  if (window.Razorpay) return;
  await new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () => {
      s.remove();
      reject(
        new Error(
          "The secure payment window could not load. Please check your connection.",
        ),
      );
    };
    document.head.appendChild(s);
  });
}
export function Checkout({
  signedIn,
  payments,
  testMode,
  addresses,
  email,
}: {
  signedIn: boolean;
  payments: boolean;
  testMode: boolean;
  addresses: (Address & { id: string })[];
  email: string;
}) {
  const { cart, products, clear } = useStore();
  const ready = useStoreReady();
  const router = useRouter();
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [errors, setErrors] = useState<Record<string, string[] | undefined>>({}),
    [address, setAddress] = useState<Partial<Address>>({ email });
  const [quote, setQuote] = useState<
    (CheckoutQuote & { fingerprint: string }) | null
  >(null);
  const validAddress = addressSchema.safeParse(address);
  const currentFingerprint = validAddress.success
    ? JSON.stringify({ items: cart, address: validAddress.data })
    : null;
  const activeQuote = quote?.fingerprint === currentFingerprint ? quote : null;
  const rows = cart.map((i) => ({
      ...i,
      product: products.find((p) => p.id === i.productId),
    })),
    subtotal = rows.reduce(
      (s, i) => s + (i.product?.price || 0) * i.quantity,
      0,
    ),
    shipping = shippingFor(subtotal),
    invalid = rows.some((i) => !i.product);
  const summaryItems =
    activeQuote?.items ||
    rows.map((i) => ({
      product_id: i.productId,
      name: i.product?.name || "Unavailable item",
      image: i.product?.image || "",
      price: i.product?.price || 0,
      quantity: i.quantity,
    }));
  const summarySubtotal = activeQuote?.subtotal ?? subtotal,
    summaryShipping = activeQuote?.shipping ?? shipping,
    summaryTotal = activeQuote?.amount ?? subtotal + shipping;
  if (!ready)
    return (
      <div className="loading-page">
        <p>Gathering your little green things…</p>
      </div>
    );
  if (!cart.length)
    return (
      <div className="container empty-state">
        <ShoppingBag size={40} />
        <h1>Your next fresh start awaits.</h1>
        <p>Add a little something to your bag before checkout.</p>
        <Link className="button" href="/shop">
          Explore the shop
        </Link>
      </div>
    );
  const field = (
    name: keyof Address,
    label: string,
    type = "text",
    autoComplete?: string,
  ) => (
    <div className="form-field">
      <label htmlFor={`checkout-${name}`}>
        {label}
        {name === "line2" ? " (optional)" : ""}
      </label>
      {name === "state" ? (
        <select
          id={`checkout-${name}`}
          name={name}
          value={address[name] || ""}
          onChange={(e) =>
            setAddress((a) => ({ ...a, [name]: e.target.value }))
          }
          required
          aria-invalid={!!errors[name]}
        >
          <option value="">Choose a state / union territory</option>
          {states.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      ) : (
        <input
          id={`checkout-${name}`}
          name={name}
          type={type}
          autoComplete={autoComplete}
          value={address[name] || ""}
          onChange={(e) =>
            setAddress((a) => ({ ...a, [name]: e.target.value }))
          }
          required={name !== "line2"}
          minLength={name === "line1" ? 8 : name === "name" ? 2 : undefined}
          maxLength={
            name === "phone"
              ? 10
              : name === "pincode"
                ? 6
                : name === "email"
                  ? 254
                  : 250
          }
          pattern={
            name === "phone"
              ? "[6-9][0-9]{9}"
              : name === "pincode"
                ? "[1-9][0-9]{5}"
                : undefined
          }
          inputMode={
            name === "phone" || name === "pincode" ? "numeric" : undefined
          }
          aria-invalid={!!errors[name]}
          aria-describedby={errors[name] ? `error-${name}` : undefined}
        />
      )}
      {errors[name] && (
        <span id={`error-${name}`} className="error-text">
          {errors[name]?.[0]}
        </span>
      )}
    </div>
  );
  return (
    <div className="container standard-page">
      <p className="eyebrow">ONE STEP CLOSER TO YOUR LITTLE GARDEN</p>
      <h1>
        A fresh <em>beginning.</em>
      </h1>
      <div className="checkout-layout">
        <form
          className="checkout-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setMessage("");
            const parsed = addressSchema.safeParse(address);
            if (!parsed.success) {
              setErrors(parsed.error.flatten().fieldErrors);
              setMessage("A few details need a little attention.");
              return;
            }
            setErrors({});
            if (!signedIn || !payments) {
              setMessage(
                "Your details look ready. Sign in to order when the store opens for payments. No order or charge has been created.",
              );
              return;
            }
            const fingerprint = JSON.stringify({
              items: cart,
              address: parsed.data,
            });
            let key = crypto.randomUUID();
            try {
              const cached = JSON.parse(
                sessionStorage.getItem("herbie-checkout") || "null",
              );
              if (cached?.fingerprint === fingerprint) key = cached.key;
              else
                sessionStorage.setItem(
                  "herbie-checkout",
                  JSON.stringify({ key, fingerprint }),
                );
            } catch {
              /* A checkout remains safe if browser session storage is unavailable. */
            }
            setBusy(true);
            try {
              const r = await fetch("/api/checkout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  items: cart,
                  address: parsed.data,
                  idempotencyKey: key,
                }),
              });
              const d = await r.json();
              if (!r.ok) {
                if (d.restartCheckout === true)
                  sessionStorage.removeItem("herbie-checkout");
                throw new Error(d.error);
              }
              if (d.confirmed) {
                clear();
                sessionStorage.removeItem("herbie-checkout");
                router.push(`/order-confirmation/${d.orderId}`);
                return;
              }
              const checkedQuote = checkoutQuoteSchema.safeParse(d);
              if (!checkedQuote.success)
                throw new Error(
                  "We could not confirm the order summary. Please check your orders before retrying.",
                );
              setQuote({ ...checkedQuote.data, fingerprint });
              if (d.amount !== summaryTotal) {
                setMessage(
                  `Your bag has been updated to ${money(d.amount)}. Review the fresh details and continue when you’re ready.`,
                );
                setBusy(false);
                return;
              }
              await loadRazorpay();
              const razorpay = new window.Razorpay!({
                key: d.key,
                amount: d.amount,
                currency: "INR",
                name: "HERBIE",
                description: testMode
                  ? "Test order — no live payment"
                  : "Your little growing journey",
                order_id: d.providerOrderId,
                prefill: {
                  name: d.address.name,
                  email: d.address.email,
                  contact: d.address.phone,
                },
                theme: { color: "#21452c" },
                modal: {
                  ondismiss: () => {
                    setBusy(false);
                    setMessage(
                      "Payment window closed. No successful payment has been confirmed. Your pending order is in your account.",
                    );
                  },
                },
                handler: async (result) => {
                  try {
                    const v = await fetch("/api/payments/verify", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ ...result, orderId: d.orderId }),
                    });
                    const resultData = await v.json();
                    if (!v.ok) throw new Error(resultData.error);
                    clear();
                    sessionStorage.removeItem("herbie-checkout");
                    router.push(`/order-confirmation/${d.orderId}`);
                  } catch (error) {
                    setMessage(
                      error instanceof Error
                        ? error.message
                        : "Payment confirmation is pending. Check your orders.",
                    );
                    setBusy(false);
                  }
                },
              });
              razorpay.on("payment.failed", () => {
                setBusy(false);
                setMessage(
                  "That payment attempt did not complete. Check your account before trying again.",
                );
              });
              razorpay.open();
            } catch (error) {
              setMessage(
                error instanceof Error
                  ? error.message
                  : "Something went wrong. Please try again.",
              );
              setBusy(false);
            }
          }}
        >
          <div className="checkout-steps">
            <Link href="/cart">Your bag</Link>
            <span>·</span>
            <span>Details & delivery</span>
            <span>·</span>
            <span>Secure payment</span>
          </div>
          {!signedIn && (
            <div className="form-notice">
              Have your little green things ready?{" "}
              <Link className="text-link" href="/login">
                Sign in to place your order.
              </Link>{" "}
              Your bag stays saved on this device.
            </div>
          )}
          {!payments && (
            <div className="form-notice">
              The store is preparing for its first harvest. Payments are
              awaiting configuration. You can check your details below; no order
              or charge will be created.
            </div>
          )}
          {testMode && (
            <div className="form-notice">
              Razorpay test mode. Use test payment details only. No real
              purchase is being made.
            </div>
          )}
          <h2>A little about you</h2>
          {field("name", "Full name", "text", "name")}
          <div className="form-row">
            {field("email", "Email address", "email", "email")}
            {field("phone", "Mobile number (India)", "tel", "tel-national")}
          </div>
          <h2>Where should your garden go?</h2>
          {addresses.length > 0 && (
            <div className="form-field">
              <label htmlFor="saved-address">Use a saved address</label>
              <select
                id="saved-address"
                defaultValue=""
                onChange={(e) => {
                  const a = addresses.find((a) => a.id === e.target.value);
                  if (a) setAddress(a);
                }}
              >
                <option value="">Enter a new address</option>
                {addresses.map((a) => (
                  <option value={a.id} key={a.id}>
                    {a.name} — {a.line1}, {a.city}
                  </option>
                ))}
              </select>
            </div>
          )}
          {field("line1", "Building / house & street", "text", "address-line1")}
          {field("line2", "Apartment / landmark", "text", "address-line2")}
          <div className="form-row">
            {field("city", "City", "text", "address-level2")}
            {field("pincode", "PIN code", "text", "postal-code")}
          </div>
          {field("state", "State / union territory", "text", "address-level1")}
          <h2>Secure payment</h2>
          <div className="payment-choice">
            <CreditCard size={23} />
            <div>
              Razorpay<small>UPI, cards, netbanking & supported wallets</small>
            </div>
            <LockKeyhole size={17} />
          </div>
          {invalid && (
            <p className="error-text">
              Stock has changed. <Link href="/cart">Update your bag</Link> to
              continue.
            </p>
          )}
          {message && (
            <div className="form-notice error" role="alert">
              {message}
            </div>
          )}
          <button
            className="button wide"
            type="submit"
            disabled={busy || invalid}
            style={{ marginTop: 25 }}
          >
            {busy
              ? "Preparing your fresh start…"
              : !payments || !signedIn
                ? "Check your details"
                : `Continue to secure payment · ${money(summaryTotal)}`}
            <LockKeyhole size={16} />
          </button>
          <p className="checkout-consent">
            By placing an order, you agree to our{" "}
            <Link href="/policies/terms">terms</Link>,{" "}
            <Link href="/policies/shipping">shipping</Link> and{" "}
            <Link href="/policies/returns">returns policies</Link>. Final
            delivery serviceability is confirmed by the store.
          </p>
        </form>
        <aside className="checkout-summary">
          <h2>Your little garden</h2>
          {summaryItems.map((i) => (
            <div key={i.product_id} className="checkout-summary-item">
              {i.image && (
                <Image src={i.image} alt={i.name} width={65} height={75} />
              )}
              <div>
                {i.name}
                <small>Quantity {i.quantity}</small>
              </div>
              <span>{money(i.price * i.quantity)}</span>
            </div>
          ))}
          <div className="summary-line">
            <span>Subtotal</span>
            <span>{money(summarySubtotal)}</span>
          </div>
          <div className="summary-line">
            <span>Delivery</span>
            <span>{summaryShipping ? money(summaryShipping) : "On us"}</span>
          </div>
          <div className="summary-line total">
            <span>Total</span>
            <span>{money(summaryTotal)}</span>
          </div>
          <p className="small muted">
            Inclusive of applicable taxes. Prices and stock are checked again
            securely before payment.
          </p>
        </aside>
      </div>
    </div>
  );
}

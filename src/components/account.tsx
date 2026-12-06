"use client";
/* eslint-disable @next/next/no-location-assign-relative-destination -- Full reload clears account-scoped client state after authentication changes. */
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  LayoutDashboard,
  UserRound,
  Package,
  MapPin,
  Heart,
  Settings,
  LogOut,
  Plus,
} from "lucide-react";
import { money } from "@/lib/catalog";
import { states, addressSchema } from "@/lib/validation";
import type { Order, Address } from "@/lib/types";
type Profile = { full_name: string; phone: string };
export const orderSteps = [
  "confirmed",
  "processing",
  "shipped",
  "out_for_delivery",
  "delivered",
];
export function OrderCard({
  order: o,
  detail = false,
}: {
  order: Order;
  detail?: boolean;
}) {
  return (
    <article className="order-card">
      <div className="order-card-header">
        <div>
          Order #{o.id.slice(0, 8).toUpperCase()}
          <small>
            {new Date(o.created_at).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </small>
        </div>
        <span className="status-badge">
          {o.status === "reserved"
            ? "Awaiting payment"
            : o.status.replaceAll("_", " ")}
        </span>
        <strong>{money(o.total)}</strong>
      </div>
      {o.order_items.map((i) => (
        <div className="order-item" key={i.id}>
          <Image src={i.image} width={70} height={75} alt={i.name} />
          <div>
            {i.name}
            <br />
            <span className="small muted">Quantity {i.quantity}</span>
          </div>
          <span>{money(i.price * i.quantity)}</span>
        </div>
      ))}
      {detail ? (
        <>
          <div className="tracking-steps">
            {orderSteps.map((s, i) => (
              <span
                className={orderSteps.indexOf(o.status) >= i ? "complete" : ""}
                key={s}
              >
                {s.replaceAll("_", " ")}
              </span>
            ))}
          </div>
          <p className="small">
            Payment:{" "}
            <span className="status-badge">
              {o.payment_status.replaceAll("_", " ")}
            </span>
          </p>
          {o.payment_status === "refund_required" && (
            <p className="form-notice">
              Your order was cancelled. A refund needs to be processed and
              confirmed by the store.
            </p>
          )}
          {o.tracking_number && (
            <p className="small">Tracking reference: {o.tracking_number}</p>
          )}
          {o.tracking_url && /^https:\/\//.test(o.tracking_url) && (
            <a
              href={o.tracking_url}
              className="button button-outline small-button"
              target="_blank"
              rel="noopener noreferrer"
            >
              Track your delivery
            </a>
          )}
          {!o.tracking_number && (
            <p className="small muted">
              Tracking information will appear here when your order is
              dispatched.
            </p>
          )}
          <div className="address-card">
            <strong>Growing at</strong>
            <p>
              {o.address.name}
              <br />
              {o.address.line1}
              <br />
              {o.address.line2}
              {o.address.line2 && <br />}
              {o.address.city}, {o.address.state} — {o.address.pincode}
            </p>
          </div>
        </>
      ) : (
        <Link className="text-link" href={`/account/orders/${o.id}`}>
          View order details
        </Link>
      )}
    </article>
  );
}
export function Account({
  section,
  name,
  email,
  profile,
  orders,
  addresses,
  totalOrders,
  activeOrders,
  page,
}: {
  section: string;
  totalOrders: number;
  activeOrders: number;
  page: number;
  name: string;
  email: string;
  profile: Profile;
  orders: Order[];
  addresses: (Address & { id: string })[];
}) {
  const router = useRouter();
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [addAddress, setAddAddress] = useState(false);
  const save = async (path: string, data: unknown) => {
    setBusy(true);
    setMessage("");
    try {
      const r = await fetch(`/api/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const d = await r.json();
      setMessage(d.message || d.error);
      if (r.ok) {
        router.refresh();
        if (path === "addresses") setAddAddress(false);
      }
      return r.ok;
    } catch {
      setMessage("Could not save. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  };
  const navigation = [
    { id: "overview", name: "Your little corner", Icon: LayoutDashboard },
    { id: "profile", name: "My profile", Icon: UserRound },
    { id: "orders", name: "My orders", Icon: Package },
    { id: "addresses", name: "Saved addresses", Icon: MapPin },
    { id: "wishlist", name: "My wishlist", Icon: Heart },
    { id: "settings", name: "Account settings", Icon: Settings },
  ];
  return (
    <div className="container standard-page">
      <p className="eyebrow">YOUR HERBIE ACCOUNT</p>
      <h1>
        Hello, <em>{name.split(" ")[0] || "grower"}.</em>
      </h1>
      <p className="muted">A little space for everything you’re growing.</p>
      <div className="account-layout">
        <nav className="account-nav" aria-label="Account navigation">
          {navigation.map(({ id, name, Icon }) => (
            <Link
              key={id}
              className={section === id ? "active" : ""}
              href={
                id === "wishlist"
                  ? "/wishlist"
                  : id === "overview"
                    ? "/account"
                    : `/account/${id}`
              }
            >
              <Icon size={18} />
              {name}
            </Link>
          ))}
          <button
            disabled={busy}
            onClick={async () => {
              if (await save("auth/logout", {})) window.location.assign("/");
            }}
          >
            <LogOut size={18} />
            Sign out
          </button>
        </nav>
        <div className="account-main">
          {message && (
            <p className="form-notice" role="status">
              {message}
            </p>
          )}
          {section === "overview" && (
            <>
              <h2>A little growing overview</h2>
              <div className="metric-grid customer">
                <div className="metric">
                  <span>Your orders</span>
                  <strong>{totalOrders}</strong>
                </div>
                <div className="metric">
                  <span>On their way</span>
                  <strong>{activeOrders}</strong>
                </div>
                <div className="metric">
                  <span>Saved addresses</span>
                  <strong>{addresses.length}</strong>
                </div>
              </div>
              <h2>Your latest beginnings</h2>
              {orders.length ? (
                orders
                  .slice(0, 3)
                  .map((o) => <OrderCard key={o.id} order={o} />)
              ) : (
                <div className="empty-state">
                  <Package size={35} />
                  <h3>Your first growing story awaits.</h3>
                  <p>When you place an order, you’ll find it here.</p>
                  <Link className="button" href="/shop">
                    Find your first kit
                  </Link>
                </div>
              )}
              <div className="form-notice">
                Need a little growing guidance? Settle into{" "}
                <Link className="text-link" href="/learn">
                  the growing journal
                </Link>
                .
              </div>
            </>
          )}
          {section === "orders" && (
            <>
              <h2>Your growing beginnings</h2>
              {orders.length ? (
                orders.map((o) => <OrderCard key={o.id} order={o} />)
              ) : (
                <div className="empty-state">
                  <Package size={35} />
                  <h3>No orders just yet.</h3>
                  <Link className="button" href="/shop">
                    Explore a fresh start
                  </Link>
                </div>
              )}
            </>
          )}
          {section === "orders" && totalOrders > 20 && (
            <div className="admin-toolbar" style={{ marginTop: 25 }}>
              {page > 1 ? (
                <Link
                  className="text-link"
                  href={`/account/orders?page=${page - 1}`}
                >
                  Newer orders
                </Link>
              ) : (
                <span />
              )}
              <span className="small muted">
                Page {page} of {Math.ceil(totalOrders / 20)}
              </span>
              {page * 20 < totalOrders && (
                <Link
                  className="text-link"
                  href={`/account/orders?page=${page + 1}`}
                >
                  Earlier orders
                </Link>
              )}
            </div>
          )}
          {section === "profile" && (
            <>
              <h2>Your little details</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  save(
                    "profile",
                    Object.fromEntries(new FormData(e.currentTarget)),
                  );
                }}
              >
                <div className="form-field">
                  <label htmlFor="profile-name">Full name</label>
                  <input
                    id="profile-name"
                    name="full_name"
                    defaultValue={profile.full_name}
                    minLength={2}
                    maxLength={100}
                    required
                    autoComplete="name"
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="profile-email">Email address</label>
                  <input
                    id="profile-email"
                    value={email}
                    type="email"
                    readOnly
                  />
                  <span className="small muted">
                    Your sign-in email is managed by Supabase Authentication.
                  </span>
                </div>
                <div className="form-field">
                  <label htmlFor="profile-phone">Mobile number</label>
                  <input
                    id="profile-phone"
                    type="tel"
                    name="phone"
                    defaultValue={profile.phone}
                    pattern="[6-9][0-9]{9}"
                    maxLength={10}
                    autoComplete="tel-national"
                  />
                </div>
                <button className="button" disabled={busy}>
                  Save my details
                </button>
              </form>
            </>
          )}
          {section === "addresses" && (
            <>
              <div className="admin-toolbar">
                <h2>Places to grow</h2>
                <button
                  className="button small-button"
                  onClick={() => setAddAddress(!addAddress)}
                >
                  <Plus size={16} />
                  Add address
                </button>
              </div>
              {addresses.map((a) => (
                <div className="address-card" key={a.id}>
                  <strong>{a.name}</strong>
                  <p>
                    {a.line1}
                    <br />
                    {a.line2}
                    {a.line2 && <br />}
                    {a.city}, {a.state} — {a.pincode}
                    <br />
                    {a.phone}
                  </p>
                  <button
                    className="text-link"
                    disabled={busy}
                    onClick={() => save("addresses/delete", { id: a.id })}
                  >
                    Remove address
                  </button>
                </div>
              ))}
              {!addresses.length && !addAddress && (
                <p className="muted">
                  No saved addresses yet. Add a place for your next growing
                  beginning.
                </p>
              )}
              {addAddress && (
                <form
                  className="admin-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const data = Object.fromEntries(
                      new FormData(e.currentTarget),
                    );
                    const parsed = addressSchema.safeParse(data);
                    if (!parsed.success) {
                      setMessage(parsed.error.issues[0].message);
                      return;
                    }
                    save("addresses", parsed.data);
                  }}
                >
                  {[
                    ["name", "Full name"],
                    ["email", "Email address"],
                    ["phone", "Mobile number"],
                    ["line1", "Building & street"],
                    ["line2", "Apartment / landmark (optional)"],
                    ["city", "City"],
                    ["pincode", "PIN code"],
                  ].map(([key, label]) => (
                    <div className="form-field" key={key}>
                      <label htmlFor={"addr-" + key}>{label}</label>
                      <input
                        id={"addr-" + key}
                        name={key}
                        required={key !== "line2"}
                        type={
                          key === "email"
                            ? "email"
                            : key === "phone"
                              ? "tel"
                              : "text"
                        }
                        defaultValue={key === "email" ? email : ""}
                        maxLength={
                          key === "pincode" ? 6 : key === "phone" ? 10 : 250
                        }
                      />
                    </div>
                  ))}
                  <div className="form-field">
                    <label htmlFor="address-state">
                      State / union territory
                    </label>
                    <select id="address-state" name="state" required>
                      <option value="">Choose your state</option>
                      {states.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <button className="button" disabled={busy}>
                    Save address
                  </button>
                </form>
              )}
            </>
          )}
          {section === "settings" && (
            <>
              <h2>Keep your little corner secure</h2>
              <p className="muted">
                Request a password reset link to your registered email.
              </p>
              <button
                className="button button-outline"
                disabled={busy}
                onClick={() => save("auth/forgot", { email })}
              >
                Send a password reset link
              </button>
              <div className="form-notice">
                For account deletion or a copy of your data,{" "}
                <Link href="/contact" className="text-link">
                  contact the store
                </Link>
                . Order records may be retained where required.
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

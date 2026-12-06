"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  Package,
  Tags,
  ShoppingBag,
  Users,
  BookOpen,
  Settings,
  Boxes,
  Plus,
  X,
  Upload,
} from "lucide-react";
import { money } from "@/lib/catalog";
import type { Product, Category, Article, Order } from "@/lib/types";
import { OrderCard } from "./account";
type Customer = {
  id: string;
  full_name: string;
  phone: string;
  created_at: string;
  orders?: Order[];
};
type Inventory = {
  id: string;
  product_id: string;
  delta: number;
  reason: string;
  created_at: string;
};
type Content = { key: string; value: string };
export type AdminData = {
  products?: Product[];
  categories?: Category[];
  articles?: Article[];
  orders?: Order[];
  customers?: Customer[];
  inventory?: Inventory[];
  content?: Content[];
  metrics?: {
    orders: number;
    revenue: number;
    customers: number;
    products: number;
  };
  lowStock?: Product[];
  count: number;
};
type Editable = Record<string, unknown>;
const blankProduct = {
  id: "",
  slug: "",
  name: "",
  category_id: "microgreens",
  description: "",
  price: 0,
  compare_at_price: null,
  stock: 0,
  image: "/media/kit.webp",
  images: [],
  highlights: [],
  included: [],
  instructions: [],
  timeline: "",
  difficulty: "Beginner friendly",
  featured: false,
  visible: false,
  activation_type: null,
};
export function Admin({
  section,
  data,
  page,
}: {
  section: string;
  data: AdminData;
  page: number;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<Editable | null>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const save = async (resource: string, input: unknown) => {
    setBusy(true);
    setMessage("");
    try {
      const r = await fetch(`/api/admin/${resource}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const d = await r.json();
      setMessage(d.message || d.error);
      if (r.ok) {
        setEditing(null);
        router.refresh();
      }
    } catch {
      setMessage("Could not connect. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  const nav = [
    ["overview", "Overview", LayoutDashboard],
    ["products", "Products", Package],
    ["categories", "Categories", Tags],
    ["orders", "Orders", ShoppingBag],
    ["customers", "Customers", Users],
    ["articles", "Journal", BookOpen],
    ["content", "Store content", Settings],
    ["inventory", "Inventory", Boxes],
  ] as const;
  const field = (
    key: string,
    label: string,
    type = "text",
    required = true,
  ) => {
    const val = editing?.[key];
    return (
      <div className="form-field" key={key}>
        <label htmlFor={"admin-" + key}>{label}</label>
        {type === "textarea" ? (
          <textarea
            id={"admin-" + key}
            required={required}
            value={Array.isArray(val) ? val.join("\n") : String(val ?? "")}
            onChange={(e) =>
              setEditing((v) => ({
                ...v,
                [key]: Array.isArray(val)
                  ? e.target.value.split("\n")
                  : e.target.value,
              }))
            }
          />
        ) : (
          <input
            id={"admin-" + key}
            required={required}
            type={type}
            min={type === "number" ? 0 : undefined}
            step={type === "number" ? 1 : undefined}
            value={String(val ?? "")}
            onChange={(e) =>
              setEditing((v) => ({
                ...v,
                [key]:
                  type === "number"
                    ? key === "compare_at_price" && !e.target.value
                      ? null
                      : Number(e.target.value)
                    : e.target.value,
              }))
            }
            readOnly={key === "id" && !!editing?.created_at}
          />
        )}
        {key === "image" && (
          <label
            className="text-link small"
            style={{ alignSelf: "start", marginTop: 8 }}
          >
            <Upload size={13} /> {busy ? "Uploading…" : "Upload an image"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy}
              style={{ display: "none" }}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setBusy(true);
                try {
                  const form = new FormData();
                  form.set("file", file);
                  const r = await fetch("/api/admin/upload", {
                    method: "POST",
                    body: form,
                  });
                  const d = await r.json();
                  if (!r.ok) throw Error(d.error);
                  setEditing((v) => ({ ...v, image: d.url }));
                } catch (err) {
                  setMessage(
                    err instanceof Error ? err.message : "Upload failed.",
                  );
                } finally {
                  setBusy(false);
                }
              }}
            />
          </label>
        )}
      </div>
    );
  };
  const checkbox = (key: string, label: string) => (
    <label
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        fontSize: 13,
        margin: "15px 0",
      }}
    >
      <input
        type="checkbox"
        checked={Boolean(editing?.[key])}
        onChange={(e) => setEditing((v) => ({ ...v, [key]: e.target.checked }))}
      />
      {label}
    </label>
  );
  const create = () => {
    setMessage("");
    setEditing(
      section === "products"
        ? blankProduct
        : section === "categories"
          ? {
              id: "",
              slug: "",
              name: "",
              description: "",
              image: "/media/kit.webp",
              visible: false,
              position: 0,
            }
          : section === "articles"
            ? {
                id: "",
                slug: "",
                title: "",
                excerpt: "",
                image: "/media/microgreens.webp",
                body: "",
                published: false,
              }
            : { key: "announcement", value: "" },
    );
  };
  return (
    <div className="container standard-page">
      <p className="eyebrow">THE HERBIE STORE ROOM</p>
      <h1>
        A little care.
        <br />
        <em>Behind every garden.</em>
      </h1>
      <div className="account-layout">
        <nav className="account-nav" aria-label="Store administration">
          {nav.map(([id, label, Icon]) => (
            <Link
              className={section === id ? "active" : ""}
              key={id}
              href={id === "overview" ? "/admin" : `/admin/${id}`}
            >
              <Icon size={18} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="account-main">
          <div className="admin-toolbar">
            <h2>{nav.find((n) => n[0] === section)?.[1]}</h2>
            {["products", "categories", "articles", "content"].includes(
              section,
            ) && (
              <button className="button small-button" onClick={create}>
                <Plus size={16} />
                Add{" "}
                {section === "articles"
                  ? "entry"
                  : section === "content"
                    ? "content"
                    : section.slice(0, -1)}
              </button>
            )}
          </div>
          {message && (
            <div className="form-notice" role="status">
              {message}
            </div>
          )}
          {section === "overview" && (
            <>
              <div className="metric-grid">
                {[
                  ["Orders", data.metrics?.orders],
                  ["Captured revenue", money(data.metrics?.revenue || 0)],
                  ["Customers", data.metrics?.customers],
                  ["Products", data.metrics?.products],
                ].map(([label, value]) => (
                  <div className="metric" key={label}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
              <h3>Needs a little attention</h3>
              {data.lowStock?.length ? (
                <div className="form-notice">
                  {data.lowStock.map((p) => (
                    <p key={p.id}>
                      {p.name}: {p.stock} available
                    </p>
                  ))}
                </div>
              ) : (
                <p className="small muted">
                  No products below five available units.
                </p>
              )}
              <h3>Recent growing beginnings</h3>
              {data.orders?.length ? (
                data.orders.map((o) => <OrderCard key={o.id} order={o} />)
              ) : (
                <p className="small muted">
                  Orders will appear here when customers begin.
                </p>
              )}
            </>
          )}
          {["products", "categories", "articles"].includes(section) && (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{section === "articles" ? "Journal entry" : "Name"}</th>
                    <th>{section === "products" ? "Price" : "Visibility"}</th>
                    <th>{section === "products" ? "Available stock" : "ID"}</th>
                    <th>Manage</th>
                  </tr>
                </thead>
                <tbody>
                  {(section === "products"
                    ? data.products
                    : section === "categories"
                      ? data.categories
                      : data.articles
                  )?.map((row) => (
                    <tr key={row.id}>
                      <td>{"title" in row ? row.title : row.name}</td>
                      <td>
                        {"price" in row
                          ? money(Number(row.price))
                          : ("published" in row ? row.published : row.visible)
                            ? "Published"
                            : "Hidden"}
                      </td>
                      <td>{"stock" in row ? Number(row.stock) : row.id}</td>
                      <td>
                        <button
                          onClick={() => {
                            setEditing({ ...row });
                            setMessage("");
                          }}
                        >
                          Edit
                        </button>
                        {section === "products" &&
                          "visible" in row &&
                          row.visible && (
                            <button
                              disabled={busy}
                              onClick={() =>
                                save("products", {
                                  action: "archive",
                                  id: row.id,
                                })
                              }
                            >
                              Archive
                            </button>
                          )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {section === "orders" && (
            <>
              <p className="small muted">
                Progress orders one step at a time. Pending provider-linked
                payments require reconciliation before cancellation. Paid
                cancellations require a refund through Razorpay.
              </p>
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Customer</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>Payment</th>
                      <th>Manage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.orders?.map((o) => (
                      <tr key={o.id}>
                        <td>#{o.id.slice(0, 8)}</td>
                        <td>{o.address.name}</td>
                        <td>{money(o.total)}</td>
                        <td>{o.status.replaceAll("_", " ")}</td>
                        <td>{o.payment_status.replaceAll("_", " ")}</td>
                        <td>
                          <button onClick={() => setEditing({ ...o })}>
                            Open order
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {section === "customers" && (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Mobile</th>
                    <th>Joined</th>
                    <th>Manage</th>
                  </tr>
                </thead>
                <tbody>
                  {data.customers?.map((c) => (
                    <tr key={c.id}>
                      <td>{c.full_name || "New grower"}</td>
                      <td>{c.phone || "Not supplied"}</td>
                      <td>
                        {new Date(c.created_at).toLocaleDateString("en-IN")}
                      </td>
                      <td>
                        <button onClick={() => setEditing({ ...c })}>
                          View & edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {section === "inventory" && (
            <>
              <h3>Available stock</h3>
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Available</th>
                      <th>Inventory health</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.products?.map((p) => (
                      <tr key={p.id}>
                        <td>{p.name}</td>
                        <td>{p.stock}</td>
                        <td>
                          {p.stock === 0
                            ? "Out of stock"
                            : p.stock < 5
                              ? "Low stock"
                              : "Ready to grow"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="small muted" style={{ marginTop: 15 }}>
                Stock excludes active checkout reservations. Edit stock on the
                product page. Every adjustment and reservation is recorded.
              </p>
              <h3>Inventory history</h3>
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Change</th>
                      <th>Reason</th>
                      <th>When</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.inventory?.map((i) => (
                      <tr key={i.id}>
                        <td>{i.product_id}</td>
                        <td>
                          {i.delta > 0 ? "+" : ""}
                          {i.delta}
                        </td>
                        <td>{i.reason}</td>
                        <td>
                          {new Date(i.created_at).toLocaleString("en-IN")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {section === "content" && (
            <>
              <p className="small muted">
                Manage the announcement, hero copy and contact FAQs. Product
                visibility and featured selections are managed under Products.
              </p>
              {data.content?.map((c) => (
                <div className="address-card" key={c.key}>
                  <strong>{c.key.replaceAll("_", " ")}</strong>
                  <p
                    style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
                  >
                    {c.value.length > 300
                      ? c.value.slice(0, 300) + "…"
                      : c.value}
                  </p>
                  <button
                    className="text-link"
                    onClick={() => setEditing({ ...c })}
                  >
                    Edit content
                  </button>
                </div>
              ))}
            </>
          )}
          {section !== "overview" && data.count === 0 && (
            <p className="form-notice">
              Nothing here yet. Your store’s records will appear as they’re
              created.
            </p>
          )}
          {editing && (
            <form
              className="admin-form"
              onSubmit={(e) => {
                e.preventDefault();
                save(section, editing);
              }}
            >
              <div className="admin-toolbar">
                <h3>
                  {section === "orders" ? "Order details" : "A little update"}
                </h3>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Close editor"
                  onClick={() => setEditing(null)}
                >
                  <X size={20} />
                </button>
              </div>
              {section === "products" && (
                <>
                  <div className="form-row">
                    {field("id", "Product ID")}
                    {field("slug", "URL slug")}
                  </div>
                  {field("name", "Product name")}
                  <div className="form-field">
                    <label htmlFor="admin-category">Category</label>
                    <select
                      id="admin-category"
                      required
                      value={String(editing.category_id)}
                      onChange={(e) =>
                        setEditing((v) => ({
                          ...v,
                          category_id: e.target.value,
                        }))
                      }
                    >
                      {data.categories?.map((c) => (
                        <option value={c.id} key={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  {field("description", "Description", "textarea")}
                  <div className="form-row">
                    {field("price", "Price in paise (₹799 = 79900)", "number")}
                    {field("stock", "Available stock", "number")}
                  </div>
                  {field(
                    "compare_at_price",
                    "Original price in paise (only for a genuine offer)",
                    "number",
                    false,
                  )}
                  {field("image", "Main image path / HTTPS URL")}
                  {field(
                    "images",
                    "Gallery image paths — one per line",
                    "textarea",
                    false,
                  )}
                  {field(
                    "highlights",
                    "Highlights — one per line",
                    "textarea",
                    false,
                  )}
                  {field(
                    "included",
                    "What’s included — one per line",
                    "textarea",
                    false,
                  )}
                  {field(
                    "instructions",
                    "Growing instructions — one per line",
                    "textarea",
                    false,
                  )}
                  <div className="form-row">
                    {field("timeline", "Growing timeline")}
                    {field("difficulty", "Experience level")}
                  </div>
                  {field(
                    "activation_type",
                    "Future HERBIE Grow kit type",
                    "text",
                    false,
                  )}
                  {checkbox("featured", "Feature on the homepage")}
                  {checkbox("visible", "Publish in the shop")}
                  <p className="small muted">
                    Demo prices have no discounts. Only publish substantiated
                    offers and real product details.
                  </p>
                </>
              )}
              {section === "categories" && (
                <>
                  <div className="form-row">
                    {field("id", "Category ID")}
                    {field("slug", "URL slug")}
                  </div>
                  {field("name", "Category name")}
                  {field("description", "Description", "textarea")}
                  {field("image", "Image path / URL")}
                  {field("position", "Display order", "number")}
                  {checkbox("visible", "Show in the shop")}
                </>
              )}
              {section === "articles" && (
                <>
                  <div className="form-row">
                    {field("id", "Entry ID")}
                    {field("slug", "URL slug")}
                  </div>
                  {field("title", "Title")}
                  {field("excerpt", "Short introduction", "textarea")}
                  {field("image", "Cover image")}
                  {field(
                    "body",
                    "Article text — separate paragraphs with a blank line",
                    "textarea",
                  )}
                  {checkbox("published", "Publish in the growing journal")}
                </>
              )}
              {section === "orders" && (
                <>
                  <OrderCard order={editing as unknown as Order} detail />
                  <div className="form-notice">
                    <p>
                      Reconcile against actual Razorpay records. These checks do
                      not initiate a charge or issue a refund.
                    </p>
                    {!editing.razorpay_order_id &&
                      field(
                        "providerOrderId",
                        "Razorpay order reference from the merchant dashboard",
                        "text",
                        false,
                      )}
                    <button
                      type="button"
                      className="button button-outline small-button"
                      disabled={busy}
                      onClick={() =>
                        save("payment-reconcile", {
                          id: editing.id,
                          providerOrderId: editing.providerOrderId || undefined,
                        })
                      }
                    >
                      Verify provider payment
                    </button>
                    {!!editing.razorpay_payment_id && (
                      <button
                        type="button"
                        className="button button-outline small-button"
                        style={{ marginLeft: 8, marginTop: 8 }}
                        disabled={busy}
                        onClick={() =>
                          save("refund-reconcile", { id: editing.id })
                        }
                      >
                        Reconcile refund history
                      </button>
                    )}
                    <p
                      className="small muted"
                      style={{ marginTop: 12, marginBottom: 0 }}
                    >
                      Issue any approved refund in the Razorpay merchant
                      dashboard. Only provider-confirmed processed refunds
                      update the order as refunded.
                    </p>
                  </div>
                  <div className="form-field">
                    <label htmlFor="admin-order-status">Order status</label>
                    <select
                      id="admin-order-status"
                      value={String(editing.status)}
                      onChange={(e) =>
                        setEditing((v) => ({ ...v, status: e.target.value }))
                      }
                    >
                      {[
                        "reserved",
                        "confirmed",
                        "processing",
                        "shipped",
                        "out_for_delivery",
                        "delivered",
                        "cancelled",
                      ].map((s) => (
                        <option key={s} value={s}>
                          {s.replaceAll("_", " ")}
                        </option>
                      ))}
                    </select>
                  </div>
                  {field(
                    "tracking_number",
                    "Actual tracking reference",
                    "text",
                    false,
                  )}
                  {field(
                    "tracking_url",
                    "Actual carrier tracking URL (HTTPS)",
                    "url",
                    false,
                  )}
                </>
              )}
              {section === "customers" && (
                <>
                  {field("full_name", "Full name")}
                  {field("phone", "Mobile number", "tel", false)}
                  <h3>Customer order history</h3>
                  {(editing.orders as Order[] | undefined)?.length ? (
                    (editing.orders as Order[]).map((o) => (
                      <OrderCard key={o.id} order={o} />
                    ))
                  ) : (
                    <p className="small muted">
                      No orders found for this customer.
                    </p>
                  )}
                </>
              )}
              {section === "content" && (
                <>
                  <div className="form-field">
                    <label htmlFor="content-key">Content area</label>
                    <select
                      id="content-key"
                      value={String(editing.key)}
                      onChange={(e) =>
                        setEditing((v) => ({ ...v, key: e.target.value }))
                      }
                    >
                      {[
                        "announcement",
                        "hero_eyebrow",
                        "hero_title",
                        "hero_description",
                        "faq",
                      ].map((k) => (
                        <option key={k} value={k}>
                          {k.replaceAll("_", " ")}
                        </option>
                      ))}
                    </select>
                  </div>
                  {field("value", "Content", "textarea")}
                  <p className="small muted">
                    For FAQs, use a JSON array: [
                    {'{"question":"Your question","answer":"Your answer"}'}].
                    Hero title supports a line break.
                  </p>
                </>
              )}
              <button className="button" disabled={busy}>
                {busy ? "Saving…" : "Save changes"}
              </button>
            </form>
          )}
          {section !== "overview" && data.count > 20 && (
            <div className="admin-toolbar" style={{ marginTop: 25 }}>
              {page > 1 ? (
                <Link
                  className="text-link"
                  href={`/admin/${section}?page=${page - 1}`}
                >
                  Previous page
                </Link>
              ) : (
                <span />
              )}
              <span className="small muted">
                Page {page} of {Math.ceil(data.count / 20)}
              </span>
              {page * 20 < data.count && (
                <Link
                  className="text-link"
                  href={`/admin/${section}?page=${page + 1}`}
                >
                  Next page
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

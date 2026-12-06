"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Heart,
  Truck,
  BookOpen,
  Sprout,
  Plus,
  ZoomIn,
  Check,
  Package,
} from "lucide-react";
import type { Product, Category, Review } from "@/lib/types";
import { useProductActions } from "./store-provider";
import { money } from "@/lib/catalog";
import { Quantity, Modal } from "./ui";
import { ProductCard } from "./product-card";
export function ProductDetail({
  product: p,
  category,
  related,
  demo,
  reviews = [],
}: {
  product: Product;
  reviews?: Review[];
  category?: Category;
  related: Product[];
  demo: boolean;
}) {
  const [image, setImage] = useState(p.image),
    [q, setQ] = useState(1),
    [zoom, setZoom] = useState(false),
    [pin, setPin] = useState(""),
    [pinMessage, setPinMessage] = useState("");
  const { add, wish, wishlist, setCartOpen } = useProductActions();
  const router = useRouter();
  const images = [...new Set([p.image, ...p.images])];
  return (
    <div className="container product-page">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span>/</span>
        <Link href="/shop">Shop</Link>
        <span>/</span>
        <Link href={`/shop?category=${p.category_id}`}>
          {category?.name || "Growing essentials"}
        </Link>
      </nav>
      <div className="pdp-grid">
        <div className="product-gallery">
          <button
            className="main-product-image"
            onClick={() => setZoom(true)}
            aria-label={`Enlarge image of ${p.name}`}
          >
            <Image
              src={image}
              fill
              alt={p.name}
              priority
              sizes="(max-width: 800px) 95vw, 50vw"
            />
            <span>
              <ZoomIn size={20} />
            </span>
          </button>
          {images.length > 1 && (
            <div className="thumbnails">
              {images.map((src) => (
                <button
                  key={src}
                  className={src === image ? "active" : ""}
                  onClick={() => setImage(src)}
                  aria-label="Select product image"
                  aria-pressed={src === image}
                >
                  <Image src={src} width={85} height={85} alt={p.name} />
                </button>
              ))}
            </div>
          )}
          <p className="small muted">
            Product imagery is illustrative. See the included-items list for the
            exact kit contents.
          </p>
        </div>
        <div className="pdp-info">
          <p className="eyebrow">{category?.name || "GROW YOUR EVERYDAY"}</p>
          <h1>{p.name}</h1>
          <div className="pdp-price">
            <span>
              {money(p.price)}
              {p.compare_at_price && (
                <del className="original-price">
                  {money(p.compare_at_price)} ·{" "}
                  {Math.round((1 - p.price / p.compare_at_price) * 100)}% less
                </del>
              )}
            </span>
            <span className="small muted">Inclusive of applicable taxes</span>
          </div>
          <p className="pdp-description">{p.description}</p>
          <p className={`stock ${p.stock ? "" : "error-text"}`}>
            {p.stock ? (
              <>
                <span /> Ready for a fresh beginning
              </>
            ) : (
              "Resting for now — out of stock"
            )}
          </p>
          <ul className="pdp-highlights">
            {p.highlights.map((h) => (
              <li key={h}>
                <Check size={17} />
                {h}
              </li>
            ))}
          </ul>
          <div className="purchase-row">
            <Quantity value={q} onChange={setQ} max={Math.min(20, p.stock)} />
            <button
              className={`icon-button heart-large ${wishlist.includes(p.id) ? "selected" : ""}`}
              aria-label="Save to wishlist"
              aria-pressed={wishlist.includes(p.id)}
              onClick={() => wish(p.id)}
            >
              <Heart
                size={21}
                fill={wishlist.includes(p.id) ? "currentColor" : "none"}
              />
            </button>
            <button
              className="button"
              disabled={!p.stock}
              onClick={() => add(p.id, q)}
            >
              Add to bag <Plus size={18} />
            </button>
          </div>
          <button
            className="button button-outline wide buy-now"
            disabled={!p.stock}
            onClick={() => {
              add(p.id, q);
              setCartOpen(false);
              router.push("/checkout");
            }}
          >
            Make it yours
          </button>
          <div className="delivery-check">
            <label htmlFor="delivery-pin">
              <Truck size={18} /> A little delivery check
            </label>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setPinMessage(
                  /^[1-9]\d{5}$/.test(pin)
                    ? "PIN format accepted. Delivery serviceability is confirmed after store setup; this is not a delivery promise."
                    : "Enter a valid 6-digit Indian PIN code.",
                );
              }}
            >
              <input
                id="delivery-pin"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                inputMode="numeric"
                maxLength={6}
                placeholder="Your 6-digit PIN code"
                required
              />
              <button>Check</button>
            </form>
            {pinMessage && (
              <p className="small" role="status">
                {pinMessage}
              </p>
            )}
            <p className="small muted">
              Delivery ₹79 · Free for orders ₹1,499 and above
            </p>
          </div>
          <div className="pdp-trust">
            <span>
              <Sprout size={19} />
              Beginner friendly
            </span>
            <span>
              <BookOpen size={19} />
              Guidance included
            </span>
            <span>
              <Package size={19} />
              Packed with care
            </span>
          </div>
          {demo && (
            <p className="demo-note">
              Preview product · Configurable demo price. Purchasing is disabled
              until the store is connected.
            </p>
          )}
        </div>
      </div>
      <div className="product-details-grid">
        <section>
          <p className="eyebrow">THE LITTLE DETAILS</p>
          <h2>
            Everything to help
            <br />
            you <em>get growing.</em>
          </h2>
          <p>Good things take a little care. We’ll help you get started.</p>
          <dl className="specs">
            <div>
              <dt>Growing pace</dt>
              <dd>{p.timeline}</dd>
            </div>
            <div>
              <dt>Experience</dt>
              <dd>{p.difficulty}</dd>
            </div>
            <div>
              <dt>Best spot</dt>
              <dd>Bright indirect light; follow the seed-specific guide</dd>
            </div>
            <div>
              <dt>Care</dt>
              <dd>Keep medium moist, with good drainage and airflow</dd>
            </div>
          </dl>
        </section>
        <section className="accordions">
          <details open>
            <summary>What’s in your little kit?</summary>
            <ul>
              {p.included.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </details>
          <details>
            <summary>How do I get started?</summary>
            <ol>
              {p.instructions.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </details>
          <details>
            <summary>Do I need a green thumb?</summary>
            <p>
              No experience is needed. Follow the included instructions, check
              on your garden daily, and adjust water and light to your space.
            </p>
          </details>
          <details>
            <summary>When can I expect to see growth?</summary>
            <p>
              {p.timeline}. Temperature, light, water and seed variety all
              affect your growing timeline.
            </p>
          </details>
          <details>
            <summary>What if I need a little help?</summary>
            <p>
              Start with our <Link href="/learn">growing journal</Link> or{" "}
              <Link href="/contact">get in touch</Link>. Clear photographs and
              details of your setup help us understand what’s happening.
            </p>
          </details>
          <details>
            <summary>Growing stories & reviews</summary>
            {reviews.length ? (
              reviews.map((review, index) => (
                <div className="customer-review" key={index}>
                  <strong aria-label={`${review.rating} out of 5 stars`}>
                    {"★".repeat(review.rating)}
                    {"☆".repeat(5 - review.rating)}
                  </strong>
                  <p>{review.body}</p>
                  <span>
                    {review.display_name} ·{" "}
                    {new Date(review.created_at).toLocaleDateString("en-IN")}
                  </span>
                </div>
              ))
            ) : (
              <p>
                No customer reviews yet. We’ll share genuine feedback here when
                growers have something to tell us.
              </p>
            )}
          </details>
        </section>
      </div>
      {related.length > 0 && (
        <section className="section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">GOOD COMPANY FOR YOUR LITTLE GARDEN</p>
              <h2>
                Keep the good things <em>growing.</em>
              </h2>
            </div>
          </div>
          <div className="product-grid">
            {related.map((p, i) => (
              <ProductCard product={p} key={p.id} index={i} />
            ))}
          </div>
        </section>
      )}
      <div className="mobile-purchase">
        <span>{money(p.price)}</span>
        <button
          className="button"
          disabled={!p.stock}
          onClick={() => add(p.id, q)}
        >
          Add to bag
        </button>
      </div>
      <Modal open={zoom} title={p.name} onClose={() => setZoom(false)}>
        <div className="zoom-image">
          <Image src={image} alt={p.name} fill sizes="90vw" />
        </div>
      </Modal>
    </div>
  );
}

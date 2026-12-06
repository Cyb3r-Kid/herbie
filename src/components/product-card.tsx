"use client";
import Link from "./link";
import Image from "next/image";
import { useState, memo } from "react";
import { Heart, Plus, Eye } from "lucide-react";
import type { Product } from "@/lib/types";
import { money } from "@/lib/catalog";
import { useProductActions } from "./store-provider";
import { Modal } from "./ui";
export const ProductCard = memo(function ProductCard({
  product: p,
  index = 0,
}: {
  product: Product;
  index?: number;
}) {
  const { add, wish, wishlist } = useProductActions();
  const [quick, setQuick] = useState(false);
  return (
    <>
      <article className="product-card">
        <div className={`product-image product-tone-${index % 4}`}>
          <Link href={`/shop/${p.slug}`} tabIndex={-1} aria-hidden="true">
            <Image
              src={p.image}
              alt={p.name}
              fill
              sizes="(max-width: 600px) 46vw, (max-width: 1000px) 45vw, 25vw"
            />
          </Link>
          {p.featured && (
            <span className="product-tag">
              {p.category_id === "gifts"
                ? "A gift of green"
                : "A lovely place to start"}
            </span>
          )}
          <button
            className={`wish-button ${wishlist.includes(p.id) ? "selected" : ""}`}
            aria-label={`${wishlist.includes(p.id) ? "Remove" : "Save"} ${p.name} ${wishlist.includes(p.id) ? "from" : "to"} wishlist`}
            aria-pressed={wishlist.includes(p.id)}
            onClick={() => wish(p.id)}
          >
            <Heart
              size={19}
              fill={wishlist.includes(p.id) ? "currentColor" : "none"}
            />
          </button>
          <button className="quick-view" onClick={() => setQuick(true)}>
            <Eye size={16} /> Quick look
          </button>
        </div>
        <div className="product-info">
          <p className="product-kicker">
            {p.category_id === "seeds"
              ? "SOW SOMETHING GOOD"
              : p.category_id === "accessories"
                ? "THE GROWING ESSENTIALS"
                : "GROW YOUR EVERYDAY"}
          </p>
          <h3>
            <Link href={`/shop/${p.slug}`}>{p.name}</Link>
          </h3>
          <p className="product-description">
            {p.category_id === "microgreens"
              ? "Little effort. Fresh little harvests."
              : p.category_id === "herbs"
                ? "Fresh flavour, a windowsill away."
                : p.category_id === "gifts"
                  ? "A little joy, beautifully bundled."
                  : p.description.split(".")[0] + "."}
          </p>
          {!!p.review_count && (
            <p className="product-review">
              ★ {p.rating?.toFixed(1)} <span>({p.review_count} reviews)</span>
            </p>
          )}
          <div className="product-bottom">
            <span className="price">
              {money(p.price)}
              {p.compare_at_price && (
                <del className="original-price">
                  {money(p.compare_at_price)}
                </del>
              )}
            </span>
            <button
              aria-label={
                p.stock < 1 ? `Sold out: ${p.name}` : `Add to bag: ${p.name}`
              }
              className="add-button"
              onClick={() => add(p.id)}
              disabled={p.stock < 1}
            >
              {p.stock < 1 ? (
                "Sold out"
              ) : (
                <>
                  <span>Add to bag</span>
                  <Plus size={17} />
                </>
              )}
            </button>
          </div>
        </div>
      </article>
      {quick && (
        <Modal open onClose={() => setQuick(false)} title={p.name}>
          <div className="quick-layout">
            <div className="quick-image">
              <Image
                src={p.image}
                fill
                sizes="(max-width: 600px) 90vw, 300px"
                alt={p.name}
              />
            </div>
            <div>
              <p className="price">{money(p.price)}</p>
              <p>{p.description}</p>
              <ul className="check-list">
                {p.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
              <button
                className="button wide"
                disabled={!p.stock}
                onClick={() => {
                  setQuick(false);
                  add(p.id);
                }}
              >
                {p.stock ? "Add to bag" : "Currently unavailable"}
              </button>
              <Link
                href={`/shop/${p.slug}`}
                onClick={() => setQuick(false)}
                className="text-link block center"
              >
                All the little details
              </Link>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
});

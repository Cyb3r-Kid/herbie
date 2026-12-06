"use client";
import Link from "next/link";
import { Heart } from "lucide-react";
import { useStore, useStoreReady } from "@/components/store-provider";
import { ProductCard } from "@/components/product-card";
export default function Wishlist() {
  const { products, wishlist } = useStore();
  const ready = useStoreReady();
  const items = products.filter((p) => wishlist.includes(p.id));
  return (
    <div className="container standard-page">
      <p className="eyebrow">FOR ANOTHER LITTLE DAY</p>
      <h1>
        Your saved <em>green things.</em>
      </h1>
      <p className="page-description">
        A little collection of growing possibilities. Sign in to save your
        favourites across devices.
      </p>
      {!ready ? (
        <p>Finding your favourites…</p>
      ) : items.length ? (
        <div className="product-grid">
          {items.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Heart size={40} strokeWidth={1} />
          <h2>A little space for your favourites.</h2>
          <p>Tap a heart on something you love. We’ll keep it here.</p>
          <Link className="button" href="/shop">
            Find a little inspiration
          </Link>
        </div>
      )}
    </div>
  );
}

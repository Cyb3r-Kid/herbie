"use client";
import Image from "next/image";
import Link from "next/link";
import { ShoppingBag, Trash2, Truck, LockKeyhole } from "lucide-react";
import { useStore } from "./store-provider";
import { Quantity } from "./ui";
import { money, shippingFor } from "@/lib/catalog";
export function CartContent({ full = false }: { full?: boolean }) {
  const { cart, products, quantity, remove, setCartOpen } = useStore();
  const rows = cart.map((i) => ({
    ...i,
    product: products.find((p) => p.id === i.productId),
  }));
  const subtotal = rows.reduce(
      (s, i) => s + (i.product?.price || 0) * i.quantity,
      0,
    ),
    shipping = shippingFor(subtotal),
    invalid = rows.some((i) => !i.product);
  if (!rows.length)
    return (
      <div className="empty-state">
        <ShoppingBag size={42} strokeWidth={1} />
        <h3>Room for a little green.</h3>
        <p>Your bag is waiting for its first growing adventure.</p>
        <Link
          className="button"
          href="/shop"
          onClick={() => setCartOpen(false)}
        >
          Explore the shop
        </Link>
      </div>
    );
  return (
    <div className={full ? "cart-layout" : ""}>
      <div>
        <div className="shipping-message">
          <Truck size={18} />
          {subtotal < 149900
            ? `You're ${money(149900 - subtotal)} away from free delivery.`
            : "Your garden ships free."}
          <div className="progress">
            <span style={{ width: `${Math.min(100, subtotal / 1499)}%` }} />
          </div>
        </div>
        <div className="cart-items">
          {rows.map((i) => (
            <div className="cart-item" key={i.productId}>
              {i.product ? (
                <Image
                  src={i.product.image}
                  alt={i.product.name}
                  width={95}
                  height={110}
                />
              ) : (
                <div className="missing-image" />
              )}
              <div className="cart-item-info">
                <Link
                  href={i.product ? `/shop/${i.product.slug}` : "/shop"}
                  onClick={() => setCartOpen(false)}
                >
                  {i.product?.name || "Unavailable product"}
                </Link>
                <p>
                  {i.product
                    ? money(i.product.price)
                    : "Please remove this item"}
                </p>
                {i.product && i.quantity > i.product.stock && (
                  <p className="error-text">
                    Stock changed. Update or remove this item.
                  </p>
                )}
                <Quantity
                  value={i.quantity}
                  max={Math.min(20, i.product?.stock || 0)}
                  onChange={(q) => quantity(i.productId, q)}
                />
              </div>
              <button
                aria-label={`Remove ${i.product?.name || "item"}`}
                className="icon-button"
                onClick={() => remove(i.productId)}
              >
                <Trash2 size={17} />
              </button>
            </div>
          ))}
        </div>
      </div>
      <div className="cart-summary">
        <h3>Your little garden</h3>
        <div>
          <span>Subtotal</span>
          <span>{money(subtotal)}</span>
        </div>
        <div>
          <span>Delivery</span>
          <span>{shipping ? money(shipping) : "On us"}</span>
        </div>
        <div className="total">
          <span>Total</span>
          <span>{money(subtotal + shipping)}</span>
        </div>
        <p className="small muted">
          All prices include applicable taxes. Final stock and totals are
          checked securely at checkout.
        </p>
        {invalid ? (
          <p className="error-text" role="alert">
            Please update unavailable items before checkout.
          </p>
        ) : (
          <Link
            href="/checkout"
            className="button wide"
            onClick={() => setCartOpen(false)}
          >
            Continue to checkout <LockKeyhole size={16} />
          </Link>
        )}
        {!full && (
          <Link
            className="text-link center block"
            href="/cart"
            onClick={() => setCartOpen(false)}
          >
            View your bag
          </Link>
        )}
      </div>
    </div>
  );
}

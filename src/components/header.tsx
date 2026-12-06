"use client";
import Image from "next/image";
import Link from "./link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Search,
  UserRound,
  Heart,
  ShoppingBag,
  Menu,
  Leaf,
} from "lucide-react";
import {
  useStore,
  useProductActions,
  useCatalogProducts,
} from "./store-provider";
import { Modal } from "./ui";
import { CartContent } from "./cart";
import type { Category } from "@/lib/types";
import { media, money } from "@/lib/catalog";
function BagButton() {
  const { cart, setCartOpen } = useStore();
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <button
      className="icon-button bag-button"
      aria-label={`Shopping bag, ${count} items`}
      onClick={() => setCartOpen(true)}
    >
      <ShoppingBag size={21} />
      <span className="bag-count">{count}</span>
    </button>
  );
}
function CartDrawer() {
  const { cart, cartOpen, setCartOpen } = useStore();
  return (
    <Modal
      title={`Your bag (${cart.reduce((sum, item) => sum + item.quantity, 0)})`}
      open={cartOpen}
      onClose={() => setCartOpen(false)}
      drawer
    >
      <CartContent />
    </Modal>
  );
}
export function Header({
  announcement,
  categories,
}: {
  announcement: string;
  categories: Category[];
}) {
  const [menu, setMenu] = useState(false),
    [search, setSearch] = useState(false),
    [query, setQuery] = useState("");
  const products = useCatalogProducts();
  const { wishlist } = useProductActions();
  const path = usePathname();
  const results = query.trim()
    ? products
        .filter((p) =>
          (
            p.name +
            " " +
            p.description +
            " " +
            p.category_id +
            " " +
            categories.find((c) => c.id === p.category_id)?.name
          )
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
        )
        .slice(0, 5)
    : products.filter((p) => p.featured).slice(0, 3);
  const links = [
    ["Home", "/"],
    ["Shop", "/shop"],
    ["Our story", "/our-story"],
    ["The growing journal", "/learn"],
  ];
  return (
    <>
      <div className="announcement">
        <Leaf size={13} />
        <span>{announcement}</span>
        <span className="announcement-end">
          Rooted in India. Growing with you.
        </span>
      </div>
      <header className="site-header">
        <div className="header-inner">
          <button
            className="icon-button mobile-menu"
            aria-label="Open menu"
            onClick={() => setMenu(true)}
          >
            <Menu size={22} />
          </button>
          <Link href="/" className="logo" aria-label="HERBIE home">
            <Image
              src={media.logo}
              alt="HERBIE"
              width={138}
              height={78}
              priority
            />
          </Link>
          <nav aria-label="Main navigation">
            {links.map(([label, href]) => (
              <Link
                className={path === href ? "active" : ""}
                key={href}
                href={href}
              >
                {label}
              </Link>
            ))}
            <Link href="/shop?category=gifts">
              Gifts that grow <span className="nav-leaf">✦</span>
            </Link>
          </nav>
          <div className="header-actions">
            <button
              className="icon-button"
              aria-label="Search products"
              onClick={() => setSearch(true)}
            >
              <Search size={21} />
            </button>
            <Link
              className="icon-button account-link"
              href="/account"
              aria-label="Your account"
            >
              <UserRound size={21} />
            </Link>
            <Link
              className="icon-button wishlist-link"
              href="/wishlist"
              aria-label={`Wishlist, ${wishlist.length} items`}
            >
              <Heart size={21} />
              {wishlist.length > 0 && (
                <span className="counter">{wishlist.length}</span>
              )}
            </Link>
            <BagButton />
          </div>
        </div>
      </header>
      <Modal
        title="Explore HERBIE"
        open={menu}
        onClose={() => setMenu(false)}
        drawer
      >
        <nav className="mobile-nav">
          {links.map(([label, href]) => (
            <Link key={href} href={href} onClick={() => setMenu(false)}>
              {label}
            </Link>
          ))}
          <Link href="/shop?category=gifts" onClick={() => setMenu(false)}>
            Gift kits
          </Link>
          <Link href="/account" onClick={() => setMenu(false)}>
            My account
          </Link>
          <Link href="/wishlist" onClick={() => setMenu(false)}>
            My wishlist
          </Link>
        </nav>
        <div className="menu-note">
          <Leaf />
          <p>
            A little space.
            <br />A whole new growing experience.
          </p>
        </div>
      </Modal>
      <Modal
        title="Find your little green thing"
        open={search}
        onClose={() => setSearch(false)}
      >
        <form
          action="/shop"
          onSubmit={() => setSearch(false)}
          className="search-form"
        >
          <Search size={21} />
          <input
            autoFocus
            aria-label="Search products"
            name="q"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try microgreens, basil, growing kits…"
          />
          <button className="button small-button" type="submit">
            Search
          </button>
        </form>
        <p className="eyebrow search-label">
          {query ? "Found in the garden" : "A few good places to start"}
        </p>
        <div className="search-results">
          {results.map((p) => (
            <Link
              key={p.id}
              href={`/shop/${p.slug}`}
              onClick={() => setSearch(false)}
            >
              <Image src={p.image} alt="" width={70} height={70} />
              <span>
                {p.name}
                <small>{money(p.price)}</small>
              </span>
            </Link>
          ))}
          {results.length === 0 && (
            <div className="empty-state">
              <p>No little greens found for “{query}”. Try “seeds” or “kit”.</p>
              <Link
                href="/shop"
                onClick={() => setSearch(false)}
                className="text-link"
              >
                Browse everything
              </Link>
            </div>
          )}
        </div>
      </Modal>
      <CartDrawer />
    </>
  );
}

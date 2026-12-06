"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X, Leaf } from "lucide-react";
import { ProductCard } from "./product-card";
import { Modal } from "./ui";
import type { Product, Category } from "@/lib/types";
export function Shop({
  products,
  categories,
  demo,
}: {
  products: Product[];
  categories: Category[];
  demo: boolean;
}) {
  const params = useSearchParams(),
    router = useRouter();
  const source = params.toString();
  const [selectedCategory, setSelectedCategory] = useState({
    source,
    value: params.get("category") || "",
  });
  const category =
    selectedCategory.source === source
      ? selectedCategory.value
      : params.get("category") || "";
  const [search, setSearch] = useState({
    source,
    value: params.get("q") || "",
  });
  // Reconcile browser navigation while keeping radio selections immediate.
  if (selectedCategory.source !== source)
    setSelectedCategory({ source, value: params.get("category") || "" });
  if (search.source !== source)
    setSearch({ source, value: params.get("q") || "" });
  const query = search.source === source ? search.value : params.get("q") || "";
  const setQuery = (value: string) => setSearch({ source, value });
  const [price, setPrice] = useState(3000),
    [stock, setStock] = useState(false),
    [sort, setSort] = useState("featured"),
    [filterOpen, setFilterOpen] = useState(false),
    [limit, setLimit] = useState(12);
  const results = useMemo(
    () =>
      products
        .filter(
          (p) =>
            (!category || p.category_id === category) &&
            p.price <= price * 100 &&
            (!stock || p.stock > 0) &&
            (!query.trim() ||
              (
                p.name +
                " " +
                p.description +
                " " +
                categories.find((c) => c.id === p.category_id)?.name
              )
                .toLowerCase()
                .includes(query.trim().toLowerCase())),
        )
        .sort((a, b) =>
          sort === "price-asc"
            ? a.price - b.price
            : sort === "price-desc"
              ? b.price - a.price
              : sort === "popular"
                ? (b.sales_count || 0) - (a.sales_count || 0)
                : sort === "newest"
                  ? Date.parse(b.created_at) - Date.parse(a.created_at)
                  : Number(b.featured) - Number(a.featured),
        ),
    [products, category, price, stock, query, sort, categories],
  );
  const choose = (id: string) => {
    setSelectedCategory({ source, value: id });
    setLimit(12);
    const p = new URLSearchParams(params.toString());
    if (id) p.set("category", id);
    else p.delete("category");
    if (query) p.set("q", query);
    else p.delete("q");
    router.replace(`/shop${p.size ? "?" + p : ""}`, { scroll: false });
  };
  const clear = () => {
    setSelectedCategory({ source, value: "" });
    setQuery("");
    setPrice(3000);
    setStock(false);
    setLimit(12);
    router.replace("/shop", { scroll: false });
  };
  const filters = (mobile = false) => (
    <>
      <div className="filter-group">
        <h3>Your kind of green</h3>
        <label>
          <input
            type="radio"
            name={mobile ? "mobile-category" : "category"}
            checked={!category}
            onChange={() => choose("")}
          />
          All the little things
        </label>
        {categories.map((c) => (
          <label key={c.id}>
            <input
              type="radio"
              name={mobile ? "mobile-category" : "category"}
              checked={category === c.id}
              onChange={() => choose(c.id)}
            />
            {c.name}
          </label>
        ))}
      </div>
      <div className="filter-group">
        <h3>A little budget</h3>
        <label htmlFor={mobile ? "mobile-price" : "price"}>
          Up to ₹{price.toLocaleString("en-IN")}
        </label>
        <input
          id={mobile ? "mobile-price" : "price"}
          type="range"
          min="100"
          max="3000"
          step="100"
          value={price}
          onChange={(e) => setPrice(Number(e.target.value))}
        />
        <div className="range-labels">
          <span>₹100</span>
          <span>₹3,000</span>
        </div>
      </div>
      <div className="filter-group">
        <h3>Ready to grow</h3>
        <label>
          <input
            type="checkbox"
            checked={stock}
            onChange={(e) => setStock(e.target.checked)}
          />
          In stock only
        </label>
      </div>
      <button className="text-link" onClick={clear}>
        Reset filters
      </button>
    </>
  );
  return (
    <>
      <div className="shop-top">
        <div className="container">
          <p className="eyebrow">THE HERBIE SHOP</p>
          <h1>
            A little green.
            <br />
            <em>For every kind of space.</em>
          </h1>
          <p>
            Thoughtful kits, good seeds, and everything for your next fresh
            start.
          </p>
        </div>
      </div>
      <div className="container shop-layout">
        <aside className="desktop-filters">
          {filters()}
          <div className="filter-help">
            <Leaf size={27} />
            <h3>Not sure where to start?</h3>
            <p>A little guidance goes a long way.</p>
            <Link
              className="text-link"
              href="/learn/beginners-guide-indoor-gardening"
            >
              Find your first steps
            </Link>
          </div>
        </aside>
        <div>
          <div className="shop-toolbar">
            <span>{results.length} little possibilities</span>
            <button
              className="mobile-filter button button-outline small-button"
              onClick={() => setFilterOpen(true)}
            >
              <SlidersHorizontal size={17} /> Filters
            </button>
            <label className="sort-label">
              Sort by{" "}
              <select
                aria-label="Sort products"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="featured">Featured</option>
                <option value="popular">Most ordered</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="newest">Newest additions</option>
              </select>
            </label>
          </div>
          <form className="shop-search" onSubmit={(e) => e.preventDefault()}>
            <Search size={19} />
            <input
              type="search"
              aria-label="Search the shop"
              placeholder="Find your next little green thing…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(12);
              }}
            />
          </form>
          {(category || query || price < 3000 || stock) && (
            <div className="active-filters">
              {category && (
                <button onClick={() => choose("")}>
                  {categories.find((c) => c.id === category)?.name || category}
                  <X size={14} />
                </button>
              )}
              {query && (
                <button onClick={() => setQuery("")}>
                  “{query}”<X size={14} />
                </button>
              )}
              {price < 3000 && (
                <button onClick={() => setPrice(3000)}>
                  Under ₹{price}
                  <X size={14} />
                </button>
              )}
              {stock && (
                <button onClick={() => setStock(false)}>
                  In stock
                  <X size={14} />
                </button>
              )}
            </div>
          )}
          {results.length ? (
            <div className="product-grid shop-product-grid">
              {results.slice(0, limit).map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Leaf size={40} />
              <h2>Nothing sprouting here just yet.</h2>
              <p>Try another search or give your filters a little room.</p>
              <button className="button" onClick={clear}>
                Explore everything
              </button>
            </div>
          )}
          {results.length > limit && (
            <button
              className="button button-outline load-more"
              onClick={() => setLimit((l) => l + 12)}
            >
              Discover a little more
            </button>
          )}
          {demo && (
            <p className="demo-note">
              Preview catalogue · Illustrative imagery and configurable demo
              prices. Live purchasing awaits store configuration.
            </p>
          )}
        </div>
      </div>
      <Modal
        title="Find your kind of green"
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        drawer
      >
        {filters(true)}
        <button className="button wide" onClick={() => setFilterOpen(false)}>
          Show {results.length} products
        </button>
      </Modal>
    </>
  );
}

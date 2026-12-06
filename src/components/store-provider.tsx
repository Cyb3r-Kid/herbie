"use client";
/* eslint-disable react-hooks/set-state-in-effect -- Hydrate external browser storage after SSR without a server/client markup mismatch. */
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  type ReactNode,
} from "react";
import type { CartItem, Product } from "@/lib/types";
type Store = {
  products: Product[];
  cart: CartItem[];
  wishlist: string[];
  add: (id: string, q?: number) => void;
  quantity: (id: string, q: number) => void;
  remove: (id: string) => void;
  wish: (id: string) => void;
  clear: () => void;
  cartOpen: boolean;
  setCartOpen: (b: boolean) => void;
  notify: (s: string) => void;
};
const Context = createContext<Store | null>(null);
const ReadyContext = createContext(false);
const ProductsContext = createContext<Product[] | null>(null);
type ProductActions = Pick<Store, "add" | "wish" | "wishlist" | "setCartOpen">;
const ProductActionsContext = createContext<ProductActions | null>(null);
export function StoreProvider({
  products,
  children,
  userId,
}: {
  products: Product[];
  children: ReactNode;
  userId: string | null;
}) {
  const [cart, setCart] = useState<CartItem[]>([]),
    [wishlist, setWishlist] = useState<string[]>([]),
    [ready, setReady] = useState(false),
    [cartOpen, setCartOpen] = useState(false),
    [toast, setToast] = useState("");
  const signedIn = Boolean(userId);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("herbie-cart") || "[]");
      if (Array.isArray(saved) && saved.length)
        setCart(
          saved
            .filter(
              (i: CartItem) =>
                typeof i.productId === "string" &&
                Number.isInteger(i.quantity) &&
                i.quantity > 0 &&
                i.quantity <= 20,
            )
            .slice(0, 50),
        );
      const w = JSON.parse(localStorage.getItem("herbie-wishlist") || "[]");
      if (!userId && Array.isArray(w) && w.length)
        setWishlist(w.filter((id: unknown) => typeof id === "string"));
    } catch {}
    setReady(true);
    if (userId)
      fetch("/api/wishlist")
        .then(async (r) => {
          if (r.ok) {
            const d = await r.json();
            setWishlist(d.ids);
          }
        })
        .catch(() => {});
  }, [userId]);
  useEffect(() => {
    try {
      if (ready) localStorage.setItem("herbie-cart", JSON.stringify(cart));
    } catch {
      /* Keep the cart usable when device storage is disabled. */
    }
  }, [cart, ready]);
  useEffect(() => {
    try {
      if (ready && !signedIn)
        localStorage.setItem("herbie-wishlist", JSON.stringify(wishlist));
    } catch {
      /* Session-only favourites remain available. */
    }
  }, [wishlist, ready, signedIn]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 4500);
    return () => clearTimeout(t);
  }, [toast]);
  const notify = useCallback((s: string) => setToast(s), []);
  const quantity = useCallback(
    (id: string, q: number) => {
      const p = products.find((p) => p.id === id);
      if (!Number.isInteger(q) || q < 1) return;
      const max = Math.min(20, p?.stock || 0);
      if (q > max) {
        notify("That quantity is not available.");
        return;
      }
      setCart((c) =>
        c.map((i) => (i.productId === id ? { ...i, quantity: q } : i)),
      );
    },
    [products, notify],
  );
  const add = useCallback(
    (id: string, q = 1) => {
      const p = products.find((p) => p.id === id);
      if (!p || !p.visible || p.stock < 1) {
        notify("This item is currently unavailable.");
        return;
      }
      if (!Number.isInteger(q) || q < 1) return;
      setCart((c) => {
        const old = c.find((i) => i.productId === id),
          amount = (old?.quantity || 0) + q;
        if (amount > Math.min(20, p.stock)) {
          notify("Maximum available quantity reached.");
          return c;
        }
        return old
          ? c.map((i) => (i.productId === id ? { ...i, quantity: amount } : i))
          : [...c, { productId: id, quantity: q }];
      });
      setCartOpen(true);
    },
    [products, notify],
  );
  const wish = useCallback(
    async (id: string) => {
      const old = wishlist;
      setWishlist((w) =>
        w.includes(id) ? w.filter((x) => x !== id) : [...w, id],
      );
      if (signedIn) {
        try {
          const r = await fetch("/api/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId: id, add: !old.includes(id) }),
          });
          if (!r.ok) throw Error();
        } catch {
          setWishlist(old);
          notify("Could not save your wishlist. Please try again.");
        }
      }
    },
    [wishlist, signedIn, notify],
  );
  const remove = useCallback(
    (id: string) => setCart((c) => c.filter((i) => i.productId !== id)),
    [],
  );
  const clear = useCallback(() => setCart([]), []);
  const value = useMemo(
    () => ({
      products,
      cart,
      wishlist,
      add,
      quantity,
      remove,
      wish,
      clear,
      cartOpen,
      setCartOpen,
      notify,
    }),
    [
      products,
      cart,
      wishlist,
      add,
      quantity,
      remove,
      wish,
      clear,
      cartOpen,
      notify,
    ],
  );
  const productActions = useMemo(
    () => ({ add, wish, wishlist, setCartOpen }),
    [add, wish, wishlist],
  );
  return (
    <Context.Provider value={value}>
      <ProductActionsContext.Provider value={productActions}>
        <ProductsContext.Provider value={products}>
          <ReadyContext.Provider value={ready}>
            {children}
            <div className={`toast ${toast ? "visible" : ""}`} role="status">
              {toast}
            </div>
          </ReadyContext.Provider>
        </ProductsContext.Provider>
      </ProductActionsContext.Provider>
    </Context.Provider>
  );
}
export function useStore() {
  const ctx = useContext(Context);
  if (!ctx) throw Error("Store provider missing");
  return ctx;
}
export function useStoreReady() {
  return useContext(ReadyContext);
}
export function useProductActions() {
  const actions = useContext(ProductActionsContext);
  if (!actions) throw Error("Store provider missing");
  return actions;
}
export function useCatalogProducts() {
  const products = useContext(ProductsContext);
  if (!products) throw Error("Store provider missing");
  return products;
}

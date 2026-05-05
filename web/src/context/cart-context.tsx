"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useAuth } from "@/context/auth-context";
import { apiFetch, getStoredToken } from "@/lib/api";
import type { CartItemDto } from "@/lib/types";

type CartState = {
  items: CartItemDto[];
  loading: boolean;
  refreshCart: () => Promise<void>;
  qtyForProduct: (productId: string) => number;
};

const CartContext = createContext<CartState | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItemDto[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshCart = useCallback(async () => {
    const token = getStoredToken();

    if (!token || !user) {
      setItems([]);
      setLoading(false);

      return;
    }

    setLoading(true);

    try {
      const data = await apiFetch<{ items: CartItemDto[] }>("/cart");

      setItems(data.items);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setItems([]);
      setLoading(false);

      return;
    }

    void refreshCart();
  }, [user, refreshCart]);

  const qtyForProduct = useCallback(
    (productId: string) =>
      items.reduce(
        (sum, line) => sum + (line.productId === productId ? line.quantity : 0),
        0,
      ),
    [items],
  );

  const value = useMemo(
    () => ({
      items,
      loading,
      refreshCart,
      qtyForProduct,
    }),
    [items, loading, refreshCart, qtyForProduct],
  );

  return (
    <CartContext.Provider value={value}>{children}</CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }

  return ctx;
}

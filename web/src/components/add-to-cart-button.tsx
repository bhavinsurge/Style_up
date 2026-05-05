"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/context/auth-context";
import { useCart } from "@/context/cart-context";
import { apiFetch } from "@/lib/api";

export function AddToCartButton({ productId }: { productId: string }) {
  const { user } = useAuth();
  const { qtyForProduct, refreshCart } = useCart();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const qty = user ? qtyForProduct(productId) : 0;
  const inBag = qty > 0;

  useEffect(() => {
    setErrorMsg(null);
  }, [productId]);

  const onClick = async () => {
    if (!user) {
      router.push("/login");

      return;
    }
    if (inBag || pending) {
      return;
    }

    setPending(true);
    setErrorMsg(null);

    try {
      await apiFetch("/cart/items", {
        method: "POST",
        body: JSON.stringify({ productId, quantity: 1 }),
      });

      await refreshCart();
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Could not add");
    } finally {
      setPending(false);
    }
  };

  const label = pending
    ? "Adding…"
    : user && inBag
      ? "Added to cart"
      : "Add to bag";

  const addedLocked = Boolean(user && inBag && !pending);

  return (
    <div className="w-full">
      <button
        type="button"
        disabled={pending || addedLocked}
        onClick={() => void onClick()}
        className={`w-full rounded-full py-2.5 text-sm font-semibold shadow-sm transition disabled:opacity-95 ${
          addedLocked
            ? "cursor-not-allowed bg-stone-400 text-white"
            : pending
              ? "cursor-wait bg-rose-600 text-white"
              : "bg-rose-600 text-white hover:bg-rose-500"
        }`}
      >
        {label}
      </button>
      {errorMsg && (
        <p className="mt-2 text-center text-xs font-medium text-red-600">{errorMsg}</p>
      )}
    </div>
  );
}

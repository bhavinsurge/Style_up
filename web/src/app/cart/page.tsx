"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { useAuth } from "@/context/auth-context";
import { useCart } from "@/context/cart-context";
import { apiFetch } from "@/lib/api";
import { productDisplayImage } from "@/lib/product-image";

function formatPrice(p: string) {
  const n = Number(p);

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

export default function CartPage() {
  const { user, loading: authLoading } = useAuth();
  const { items, loading: cartLoading, refreshCart } = useCart();
  const [mutationError, setMutationError] = useState<string | null>(null);

  const updateQty = async (cartItemId: string, quantity: number) => {
    setMutationError(null);

    try {
      await apiFetch(`/cart/items/${cartItemId}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity }),
      });
      await refreshCart();
    } catch (e) {
      setMutationError(e instanceof Error ? e.message : "Update failed");
    }
  };

  const remove = async (cartItemId: string) => {
    setMutationError(null);

    try {
      await apiFetch(`/cart/items/${cartItemId}`, { method: "DELETE" });
      await refreshCart();
    } catch (e) {
      setMutationError(e instanceof Error ? e.message : "Remove failed");
    }
  };

  if (authLoading) {
    return (
      <div className="py-20 text-center text-stone-500">Loading session…</div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <p className="text-stone-600">Log in to view your bag.</p>
        <Link
          href="/login"
          className="mt-6 inline-block rounded-full bg-rose-600 px-8 py-2.5 text-sm font-bold text-white"
        >
          Log in
        </Link>
      </div>
    );
  }

  if (cartLoading && items.length === 0) {
    return (
      <div className="py-20 text-center text-stone-500">Loading bag…</div>
    );
  }

  const total = items.reduce(
    (sum, line) => sum + Number(line.product.price) * line.quantity,
    0,
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold text-stone-900">Your bag</h1>
      {mutationError && (
        <p className="mt-4 text-sm text-red-600">{mutationError}</p>
      )}

      <ul className="mt-10 space-y-6">
        {items.map((line) => {
          const img = productDisplayImage(line.product);

          return (
            <li
              key={line.id}
              className="flex gap-4 border-b border-stone-200 pb-6"
            >
              <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-stone-100">
                {img ? (
                  <Image
                    src={img}
                    alt={line.product.name}
                    fill
                    className="object-cover"
                    sizes="96px"
                  />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-stone-900">{line.product.name}</p>
                <p className="text-xs text-stone-500">
                  {line.product.color} · {line.product.size}
                </p>
                <p className="mt-1 text-sm font-bold text-rose-700">
                  {formatPrice(line.product.price)} each
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <label className="text-xs text-stone-600">
                    Qty{" "}
                    <input
                      type="number"
                      min={1}
                      value={line.quantity}
                      onChange={(e) => {
                        const q = Number(e.target.value);

                        if (q >= 1) {
                          void updateQty(line.id, q);
                        }
                      }}
                      className="ml-1 w-16 rounded-lg border border-stone-300 bg-white px-2 py-1 text-sm"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => void remove(line.id)}
                    className="text-xs font-semibold text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {items.length === 0 && !cartLoading && (
        <p className="mt-12 text-center text-stone-500">
          Your bag is empty — browse{" "}
          <Link href="/shop" className="font-semibold text-rose-700 underline">
            shop
          </Link>
          .
        </p>
      )}

      {items.length > 0 && (
        <div className="mt-10 flex items-center justify-between border-t border-stone-200 pt-6">
          <span className="text-lg font-bold text-stone-900">Total</span>
          <span className="text-2xl font-bold text-stone-900">
            {formatPrice(String(total))}
          </span>
        </div>
      )}
    </div>
  );
}

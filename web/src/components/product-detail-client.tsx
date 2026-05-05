"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { useAuth } from "@/context/auth-context";
import { useCart } from "@/context/cart-context";
import { apiFetch } from "@/lib/api";
import { productDisplayImage } from "@/lib/product-image";
import type { ProductDto } from "@/lib/types";

const SIZE_CHART: Record<ProductDto["category"], string[]> = {
  CLOTHING: ["XS", "S", "M", "L", "XL", "XXL"],
  ACCESSORIES: ["One size", "S", "M", "L", "Classic"],
  FOOTWEAR: ["6", "7", "8", "9", "10", "11", "UK 7", "UK 8", "UK 9"],
  GROOMING: ["30ml", "50ml", "75ml", "100ml", "150ml", "200ml"],
  MAKEUP: ["3g", "4g", "8g", "12ml", "30ml", "40ml"],
};

function sizeOptions(product: ProductDto): string[] {
  const base = SIZE_CHART[product.category] ?? ["One size"];

  return [...new Set([...base, product.size])];
}

function formatInr(price: string) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(price));
}

type Props = {
  product: ProductDto;
  categoryLabel: string;
};

export function ProductDetailClient({ product, categoryLabel }: Props) {
  const router = useRouter();
  const mainImg = productDisplayImage(product);
  const thumbs = useMemo(
    () => (mainImg ? [mainImg, mainImg, mainImg, mainImg] : []),
    [mainImg],
  );
  const [activeImg, setActiveImg] = useState(mainImg ?? "");
  const [qty, setQty] = useState(1);
  const [pending, setPending] = useState(false);
  const [pin, setPin] = useState("");
  const [openSection, setOpenSection] = useState<"details" | "desc" | "care" | null>(
    "details",
  );

  const { user } = useAuth();
  const { qtyForProduct, refreshCart } = useCart();
  const inBag = user ? qtyForProduct(product.id) > 0 : false;

  const sizes = sizeOptions(product);

  const addToBag = async () => {
    if (!user) {
      router.push("/login");

      return;
    }
    if (inBag || pending) {
      return;
    }

    setPending(true);

    try {
      await apiFetch("/cart/items", {
        method: "POST",
        body: JSON.stringify({ productId: product.id, quantity: qty }),
      });
      await refreshCart();
    } finally {
      setPending(false);
    }
  };

  const checkPin = () => {
    if (!pin.trim()) {
      return;
    }
    window.alert(
      "Delivery check is a demo — connect a carrier API to validate pincodes.",
    );
  };

  const toggle = (s: typeof openSection) => {
    setOpenSection((cur) => (cur === s ? null : s));
  };

  return (
    <div className="mx-auto max-w-6xl px-4">
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
        <div className="flex flex-col gap-4 sm:flex-row lg:gap-4">
          {thumbs.length > 0 && (
            <div className="flex shrink-0 flex-row gap-2 sm:flex-col sm:gap-3">
              {thumbs.map((src, i) => (
                <button
                  key={`${src}-${i}`}
                  type="button"
                  onClick={() => setActiveImg(src)}
                  className={`relative h-20 w-16 overflow-hidden rounded-lg border-2 bg-stone-100 sm:h-24 sm:w-18 ${
                    activeImg === src
                      ? "border-rose-600 ring-1 ring-rose-200"
                      : "border-transparent opacity-80 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={src}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="72px"
                  />
                </button>
              ))}
            </div>
          )}
          <div
            className="relative min-h-[320px] flex-1 overflow-hidden rounded-2xl bg-stone-100 sm:min-h-[420px]"
            style={{ aspectRatio: "3 / 4" }}
          >
            {activeImg ? (
              <Image
                src={activeImg}
                alt={product.name}
                fill
                className="object-cover"
                priority
                sizes="(max-width:1024px) 100vw, 50vw"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-stone-400">
                No image
              </div>
            )}
          </div>
        </div>

        <div className="lg:pt-2">
          <p className="text-sm font-medium uppercase tracking-wide text-stone-500">
            {categoryLabel}
          </p>
          <h1 className="mt-2 text-3xl font-bold leading-tight text-stone-900 md:text-4xl">
            {product.name}
          </h1>
          <p className="mt-2 text-sm text-stone-600">
            Color: <span className="font-medium text-stone-900">{product.color}</span>
          </p>

          <div className="mt-6 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-bold text-stone-900">
              {formatInr(product.price)}
            </span>
            <span className="text-sm text-stone-500">Price incl. of all taxes</span>
          </div>

          <div className="mt-8 border-t border-stone-200 pt-8">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-stone-800">
                Select size{" "}
                <span className="font-normal text-stone-500">(this SKU)</span>
              </span>
              <button
                type="button"
                className="text-xs font-semibold uppercase tracking-wide text-rose-700 underline-offset-2 hover:underline"
              >
                Size chart
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {sizes.map((s) => {
                const isSku = s === product.size;

                return (
                  <button
                    key={s}
                    type="button"
                    disabled={!isSku}
                    title={
                      isSku
                        ? "In stock for this product"
                        : "Different variant — browse shop for other sizes"
                    }
                    className={`min-w-11 rounded-lg border px-3 py-2 text-sm font-semibold transition ${
                      isSku
                        ? "border-rose-600 bg-rose-50 text-rose-900"
                        : "cursor-not-allowed border-stone-200 bg-stone-50 text-stone-400"
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8">
            <label
              htmlFor="p-qty"
              className="text-sm font-semibold text-stone-800"
            >
              Quantity
            </label>
            <select
              id="p-qty"
              value={qty}
              disabled={inBag}
              onChange={(e) => setQty(Number(e.target.value))}
              className="mt-2 w-full max-w-[200px] rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/30 disabled:bg-stone-100"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-stretch">
            <button
              type="button"
              disabled={pending || inBag}
              onClick={() => void addToBag()}
              className={`flex-1 rounded-full py-3.5 text-sm font-bold uppercase tracking-wide shadow-md transition ${
                inBag
                  ? "cursor-not-allowed bg-stone-400 text-white"
                  : "bg-rose-600 text-white hover:bg-rose-500 disabled:opacity-70"
              }`}
            >
              {pending ? "Adding…" : inBag ? "Added to cart" : "Add to bag"}
            </button>
            <button
              type="button"
              className="rounded-full border-2 border-stone-900 bg-white px-6 py-3.5 text-sm font-bold text-stone-900 hover:bg-stone-50"
            >
              ♡ Wishlist
            </button>
          </div>

          <div className="mt-6 flex flex-wrap gap-3 text-xs text-stone-500">
            <span className="rounded-full border border-stone-200 px-3 py-1">
              Share
            </span>
            <button
              type="button"
              className="rounded-full border border-stone-200 px-3 py-1 hover:bg-stone-100"
              onClick={() => {
                void navigator.clipboard.writeText(window.location.href);
              }}
            >
              Copy link
            </button>
          </div>

          <div className="mt-10 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
            <p className="text-sm font-semibold text-stone-900">Delivery details</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Pincode"
                maxLength={8}
                className="min-w-[140px] flex-1 rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-rose-500"
              />
              <button
                type="button"
                onClick={checkPin}
                className="rounded-full bg-stone-900 px-5 py-2 text-sm font-bold text-white hover:bg-stone-800"
              >
                Check
              </button>
            </div>
          </div>

          <div className="mt-10 divide-y divide-stone-200 border-y border-stone-200">
            <div>
              <button
                type="button"
                className="flex w-full items-center justify-between py-4 text-left text-sm font-bold text-stone-900"
                onClick={() => toggle("details")}
              >
                Product details
                <span className="text-stone-400">{openSection === "details" ? "−" : "+"}</span>
              </button>
              {openSection === "details" && (
                <div className="pb-4 text-sm leading-relaxed text-stone-600">
                  <p>
                    <span className="font-semibold text-stone-800">SKU size:</span>{" "}
                    {product.size}
                  </p>
                  <p className="mt-2">
                    <span className="font-semibold text-stone-800">Color:</span>{" "}
                    {product.color}
                  </p>
                  <p className="mt-2">
                    <span className="font-semibold text-stone-800">Department:</span>{" "}
                    {categoryLabel}
                  </p>
                  <p className="mt-2 text-xs text-stone-500">
                    Country of origin and manufacturer details can be shown here for
                    compliance — demo copy only.
                  </p>
                </div>
              )}
            </div>
            <div>
              <button
                type="button"
                className="flex w-full items-center justify-between py-4 text-left text-sm font-bold text-stone-900"
                onClick={() => toggle("desc")}
              >
                Product description
                <span className="text-stone-400">{openSection === "desc" ? "−" : "+"}</span>
              </button>
              {openSection === "desc" && (
                <div className="pb-4 text-sm leading-relaxed text-stone-600">
                  {product.description?.trim()
                    ? product.description.trim()
                    : `${product.name} — ${product.color} finish, size ${product.size}. Styled for everyday wear with the quality you expect from Style Hub.`}
                </div>
              )}
            </div>
            <div>
              <button
                type="button"
                className="flex w-full items-center justify-between py-4 text-left text-sm font-bold text-stone-900"
                onClick={() => toggle("care")}
              >
                Care &amp; materials
                <span className="text-stone-400">{openSection === "care" ? "−" : "+"}</span>
              </button>
              {openSection === "care" && (
                <div className="pb-4 text-sm leading-relaxed text-stone-600">
                  Follow garment / product label instructions. Avoid harsh chemicals on
                  delicate finishes. Store in a cool, dry place.
                </div>
              )}
            </div>
          </div>

          <p className="mt-8 text-center text-xs text-stone-500">
            Need help?{" "}
            <Link href="/account" className="font-semibold text-rose-700 hover:underline">
              Account
            </Link>{" "}
            ·{" "}
            <Link href="/shop" className="font-semibold text-rose-700 hover:underline">
              Continue shopping
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

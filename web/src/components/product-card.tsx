import Image from "next/image";
import Link from "next/link";

import { productDisplayImage } from "@/lib/product-image";
import type { ProductDto } from "@/lib/types";

import { AddToCartButton } from "./add-to-cart-button";

export function ProductCard({
  product,
  showAddToCart = true,
}: {
  product: ProductDto;

  showAddToCart?: boolean;
}) {
  const img = productDisplayImage(product);
  const label =
    product.category.charAt(0) + product.category.slice(1).toLowerCase();

  const formatted = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(product.price));

  return (
    <article
      className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:shadow-md"
      style={{ display: "flex", flexDirection: "column", minWidth: 0 }}
    >
      <Link
        href={`/shop/${product.id}`}
        className="relative block w-full bg-stone-100 overflow-hidden"
        style={{
          position: "relative",
          width: "100%",
          aspectRatio: "3 / 4",
          overflow: "hidden",
        }}
      >
        {img ? (
          <Image
            src={img}
            alt={product.name}
            fill
            className="object-cover transition duration-500 group-hover:scale-[1.03]"
            sizes="(max-width:768px) 50vw, 25vw"
          />
        ) : (
          <div className="flex h-full min-h-[200px] items-center justify-center text-sm text-stone-400">
            No image
          </div>
        )}
        <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-stone-700 shadow">
          {label}
        </span>
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <Link href={`/shop/${product.id}`} className="block min-h-0 flex-1">
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-stone-900 hover:text-rose-800">
            {product.name}
          </h3>
          <p className="mt-1 text-xs text-stone-500">
            {product.color} · {product.size}
          </p>
          <p className="mt-2 text-base font-bold text-rose-700">{formatted}</p>
        </Link>
        {showAddToCart && (
          <div className="mt-auto pt-3">
            <AddToCartButton productId={product.id} />
          </div>
        )}
      </div>
    </article>
  );
}

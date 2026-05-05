import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductCard } from "@/components/product-card";
import { ProductDetailClient } from "@/components/product-detail-client";
import { fetchProductById, fetchRelatedProducts } from "@/lib/products-server";

const CATEGORY_LABEL: Record<string, string> = {
  CLOTHING: "Clothing",
  ACCESSORIES: "Accessories",
  FOOTWEAR: "Footwear",
  GROOMING: "Grooming",
  MAKEUP: "Makeup",
};

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await fetchProductById(id);

  if (!product) {
    notFound();
  }

  const related = await fetchRelatedProducts(product.category, product.id, 8);
  const catLabel = CATEGORY_LABEL[product.category] ?? product.category;

  return (
    <div className="bg-stone-50 pb-20">
      <div className="mx-auto max-w-6xl px-4 py-6 text-xs text-stone-600">
        <Link href="/" className="hover:text-rose-700">
          Home
        </Link>
        <span className="mx-2 text-stone-400">/</span>
        <Link href="/shop" className="hover:text-rose-700">
          Shop
        </Link>
        <span className="mx-2 text-stone-400">/</span>
        <Link
          href={`/shop?category=${product.category}`}
          className="hover:text-rose-700"
        >
          {catLabel}
        </Link>
        <span className="mx-2 text-stone-400">/</span>
        <span className="font-medium text-stone-900">{product.name}</span>
      </div>

      <ProductDetailClient product={product} categoryLabel={catLabel} />

      {related.length > 0 && (
        <section className="mx-auto mt-16 max-w-6xl border-t border-stone-200 px-4 pt-12">
          <h2 className="text-xl font-bold text-stone-900">You may also like</h2>
          <p className="mt-1 text-sm text-stone-500">More from {catLabel}</p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <div className="mx-auto mt-16 max-w-6xl px-4">
        <div className="rounded-2xl bg-rose-600 px-6 py-4 text-center text-sm font-bold uppercase tracking-wide text-white">
          Style Hub — curated fashion · grooming · glam
        </div>
      </div>
    </div>
  );
}

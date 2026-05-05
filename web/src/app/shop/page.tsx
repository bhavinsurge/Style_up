import { ProductCard } from "@/components/product-card";
import { fetchProductsList } from "@/lib/products-server";

const LABELS: Record<string, string> = {
  CLOTHING: "Clothing",
  ACCESSORIES: "Accessories",
  FOOTWEAR: "Footwear",
  GROOMING: "Grooming",
  MAKEUP: "Makeup",
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category: cat } = await searchParams;
  const qs = cat ? `?category=${encodeURIComponent(cat)}` : "";
  const products = await fetchProductsList(qs);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="border-b border-stone-200 pb-6">
        <h1 className="text-3xl font-bold text-stone-900">Shop</h1>
        <p className="mt-2 text-sm text-stone-500">
          {cat ? `Browse ${LABELS[cat] ?? cat}` : "All departments"}
        </p>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>

      {products.length === 0 && (
        <p className="mt-16 text-center text-stone-500">
          Nothing in this edit yet — pick another aisle or plug in the catalogue.
        </p>
      )}
    </div>
  );
}

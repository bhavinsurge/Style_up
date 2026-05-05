import type { ProductDto } from "@/lib/types";
import { ENV } from "@/shared/config/env";

const base = () => ENV.NEXT_PUBLIC_API_URL;

/** `queryString` is empty or starts with `?` (e.g. `?category=CLOTHING`). */
export async function fetchProductsList(
  queryString = "",
): Promise<ProductDto[]> {
  const url = `${base()}/products${queryString}`;
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) {
      return [];
    }
    return (await res.json()) as ProductDto[];
  } catch {
    return [];
  }
}

export async function fetchProductById(id: string): Promise<ProductDto | null> {
  try {
    const res = await fetch(`${base()}/products/${id}`, { cache: "no-store" });
    if (res.status === 404) {
      return null;
    }
    if (!res.ok) {
      return null;
    }

    return res.json() as Promise<ProductDto>;
  } catch {
    return null;
  }
}

export async function fetchRelatedProducts(
  category: ProductDto["category"],
  excludeId: string,
  limit = 8,
): Promise<ProductDto[]> {
  const qs = new URLSearchParams({
    category,
    exclude: excludeId,
    limit: String(limit),
  });
  const url = `${base()}/products?${qs.toString()}`;
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) {
      return [];
    }
    return (await res.json()) as ProductDto[];
  } catch {
    return [];
  }
}

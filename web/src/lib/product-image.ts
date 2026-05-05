/** Prefer storefront column; fall back to legacy `image_url`. */
export function productDisplayImage(product: {
  productImage?: string | null;
  imageUrl?: string | null;
}): string | null {
  return product.productImage ?? product.imageUrl ?? null;
}

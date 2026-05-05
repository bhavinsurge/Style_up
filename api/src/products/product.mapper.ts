import type { Color, Product, ProductCategory, Size } from "../generated/prisma/client";

/** JSON shape consumed by Style-up web (flat color/size strings + optional hex on color for future UI). */
export type ProductApiRow = {
  id: string;
  name: string;
  description: string | null;
  category: ProductCategory;
  price: string;
  color: string;
  size: string;
  imageUrl: string | null;
  productImage: string | null;
};

export type ProductWithColorSize = Product & {
  color: Color;
  size: Size;
};

export function mapProduct(entity: ProductWithColorSize): ProductApiRow {
  return {
    id: entity.id,
    name: entity.name,
    description: entity.description,
    category: entity.category,
    price: String(entity.price),
    color: entity.color.name,
    size: entity.size.label,
    imageUrl: entity.imageUrl,
    productImage: entity.productImage,
  };
}

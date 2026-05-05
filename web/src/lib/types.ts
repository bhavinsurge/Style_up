export type ProductDto = {
  id: string;
  name: string;
  description: string | null;
  category:
    | "CLOTHING"
    | "ACCESSORIES"
    | "FOOTWEAR"
    | "GROOMING"
    | "MAKEUP";
  price: string;
  color: string;
  size: string;
  imageUrl: string | null;
  productImage: string | null;
};

export type CartItemDto = {
  id: string;
  userId: string;
  productId: string;
  quantity: number;
  product: ProductDto;
};

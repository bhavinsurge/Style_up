import { Injectable, NotFoundException } from "@nestjs/common";

import { mapProduct } from "../products/product.mapper";
import { PrismaService } from "../prisma/prisma.service";
import { AddCartItemDto } from "./dto/add-cart-item.dto";
import { UpdateCartItemDto } from "./dto/update-cart-item.dto";

@Injectable()
export class CartService {
  constructor(private prisma: PrismaService) {}

  async getCart(userId: string) {
    const items = await this.prisma.cartItem.findMany({
      where: { userId },
      include: { product: { include: { color: true, size: true } } },
      orderBy: { createdAt: "desc" },
    });

    return {
      items: items.map((row) => ({
        ...row,
        product: mapProduct(row.product),
      })),
    };
  }

  async addItem(userId: string, dto: AddCartItemDto) {
    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
    });
    if (!product) {
      throw new NotFoundException("Product not found");
    }

    const existing = await this.prisma.cartItem.findUnique({
      where: {
        userId_productId: { userId, productId: dto.productId },
      },
    });

    if (existing) {
      const updated = await this.prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + dto.quantity },
        include: { product: { include: { color: true, size: true } } },
      });
      return {
        ...updated,
        product: mapProduct(updated.product),
      };
    }

    const created = await this.prisma.cartItem.create({
      data: {
        userId,
        productId: dto.productId,
        quantity: dto.quantity,
      },
      include: { product: { include: { color: true, size: true } } },
    });
    return {
      ...created,
      product: mapProduct(created.product),
    };
  }

  async updateItem(userId: string, cartItemId: string, dto: UpdateCartItemDto) {
    const item = await this.prisma.cartItem.findFirst({
      where: { id: cartItemId, userId },
    });
    if (!item) {
      throw new NotFoundException("Cart item not found");
    }
    const updated = await this.prisma.cartItem.update({
      where: { id: cartItemId },
      data: { quantity: dto.quantity },
      include: { product: { include: { color: true, size: true } } },
    });
    return {
      ...updated,
      product: mapProduct(updated.product),
    };
  }

  async removeItem(userId: string, cartItemId: string) {
    const item = await this.prisma.cartItem.findFirst({
      where: { id: cartItemId, userId },
    });
    if (!item) {
      throw new NotFoundException("Cart item not found");
    }
    await this.prisma.cartItem.delete({ where: { id: cartItemId } });
    return { ok: true };
  }
}

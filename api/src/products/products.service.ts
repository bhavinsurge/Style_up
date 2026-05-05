import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { ProductCategory } from "../generated/prisma/enums";
import { PrismaService } from "../prisma/prisma.service";
import { mapProduct } from "./product.mapper";

const PRODUCT_CATEGORIES = new Set<string>(Object.values(ProductCategory));

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  async findAll(category?: string, excludeId?: string, limit?: number) {
    let filter: { category?: ProductCategory } | undefined;

    if (category !== undefined && category !== "") {
      if (!PRODUCT_CATEGORIES.has(category)) {
        throw new BadRequestException(
          `Invalid category. Allowed: ${[...PRODUCT_CATEGORIES].join(", ")}`,
        );
      }
      filter = { category: category as ProductCategory };
    }

    let take: number | undefined;
    if (limit !== undefined) {
      if (!Number.isFinite(limit) || limit < 1 || limit > 100) {
        throw new BadRequestException("limit must be between 1 and 100");
      }
      take = Math.floor(limit);
    }

    const rows = await this.prisma.product.findMany({
      where: {
        ...filter,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      orderBy: { createdAt: "desc" },
      include: { color: true, size: true },
      ...(take !== undefined ? { take } : {}),
    });

    return rows.map(mapProduct);
  }

  async findOne(id: string) {
    const p = await this.prisma.product.findUnique({
      where: { id },
      include: { color: true, size: true },
    });
    if (!p) {
      throw new NotFoundException("Product not found");
    }
    return mapProduct(p);
  }
}

import {
  BadRequestException,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
} from "@nestjs/common";

import { ProductsService } from "./products.service";

@Controller("products")
export class ProductsController {
  constructor(private products: ProductsService) {}

  /**
   * Optional: `category`, `exclude` (UUID to omit), `limit` (1–100, caps page size).
   */
  @Get()
  findAll(
    @Query("category") category?: string,
    @Query("exclude") exclude?: string,
    @Query("limit") limitRaw?: string,
  ) {
    let limit: number | undefined;
    if (limitRaw !== undefined && limitRaw !== "") {
      const n = Number.parseInt(limitRaw, 10);
      if (!Number.isFinite(n)) {
        throw new BadRequestException("limit must be a number");
      }
      limit = n;
    }

    return this.products.findAll(category, exclude, limit);
  }

  @Get(":id")
  findOne(@Param("id", ParseUUIDPipe) id: string) {
    return this.products.findOne(id);
  }
}

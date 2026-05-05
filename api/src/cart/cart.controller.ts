import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";

import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import type { JwtUser } from "../auth/jwt.strategy";
import { CartService } from "./cart.service";
import { AddCartItemDto } from "./dto/add-cart-item.dto";
import { UpdateCartItemDto } from "./dto/update-cart-item.dto";

@Controller("cart")
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private cart: CartService) {}

  @Get()
  getCart(@Req() req: { user: JwtUser }) {
    return this.cart.getCart(req.user.userId);
  }

  @Post("items")
  addItem(@Req() req: { user: JwtUser }, @Body() dto: AddCartItemDto) {
    return this.cart.addItem(req.user.userId, dto);
  }

  @Patch("items/:cartItemId")
  updateItem(
    @Req() req: { user: JwtUser },
    @Param("cartItemId", ParseUUIDPipe) cartItemId: string,
    @Body() dto: UpdateCartItemDto,
  ) {
    return this.cart.updateItem(req.user.userId, cartItemId, dto);
  }

  @Delete("items/:cartItemId")
  removeItem(
    @Req() req: { user: JwtUser },
    @Param("cartItemId", ParseUUIDPipe) cartItemId: string,
  ) {
    return this.cart.removeItem(req.user.userId, cartItemId);
  }
}

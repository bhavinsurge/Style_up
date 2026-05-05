import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";

import type { Gender } from "../generated/prisma/enums";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { UpdateProfileDto } from "./dto/update-profile.dto";
import { PrismaService } from "../prisma/prisma.service";

type DbUserPublic = {
  id: string;
  userName: string;
  email: string;
  phone: string | null;
  dateOfBirth: Date | null;
  gender: Gender | null;
  createdAt: Date;
};

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  private toPublicUser(user: DbUserPublic) {
    return {
      id: user.id,
      userName: user.userName,
      email: user.email,
      phone: user.phone,
      dateOfBirth: user.dateOfBirth
        ? user.dateOfBirth.toISOString().slice(0, 10)
        : null,
      gender: user.gender,
      createdAt: user.createdAt,
    };
  }

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException("Email already registered");
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        userName: dto.userName,
        email: dto.email,
        phone: dto.phone.trim(),
        passwordHash,
        dateOfBirth: dto.dateOfBirth
          ? new Date(`${dto.dateOfBirth}T00:00:00.000Z`)
          : undefined,
        gender: dto.gender as Gender,
      },
      select: {
        id: true,
        userName: true,
        email: true,
        phone: true,
        dateOfBirth: true,
        gender: true,
        createdAt: true,
      },
    });

    const accessToken = await this.signToken(user.id, user.email);
    return { user: this.toPublicUser(user), accessToken };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user) {
      throw new UnauthorizedException("Invalid credentials");
    }

    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException("Invalid credentials");
    }

    const accessToken = await this.signToken(user.id, user.email);
    return {
      accessToken,
      user: this.toPublicUser({
        id: user.id,
        userName: user.userName,
        email: user.email,
        phone: user.phone,
        dateOfBirth: user.dateOfBirth,
        gender: user.gender,
        createdAt: user.createdAt,
      }),
    };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        userName: true,
        email: true,
        phone: true,
        dateOfBirth: true,
        gender: true,
        createdAt: true,
      },
    });
    if (!user) {
      throw new UnauthorizedException();
    }
    return this.toPublicUser(user as DbUserPublic);
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const data: {
      userName?: string;
      phone?: string;
      dateOfBirth?: Date | null;
      gender?: Gender | null;
    } = {};

    if (dto.userName !== undefined) {
      data.userName = dto.userName;
    }
    if (dto.phone !== undefined) {
      data.phone = dto.phone.trim();
    }
    if (dto.dateOfBirth !== undefined) {
      data.dateOfBirth = dto.dateOfBirth
        ? new Date(`${dto.dateOfBirth}T00:00:00.000Z`)
        : null;
    }
    if (dto.gender !== undefined) {
      data.gender = dto.gender as Gender;
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        userName: true,
        email: true,
        phone: true,
        dateOfBirth: true,
        gender: true,
        createdAt: true,
      },
    });

    return this.toPublicUser(user as DbUserPublic);
  }

  private signToken(sub: string, email: string) {
    return this.jwt.signAsync({ sub, email });
  }
}

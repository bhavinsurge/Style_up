import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";

import { GenderField } from "../types/profile-enums";

export class RegisterDto {
  @IsString()
  @MinLength(1)
  userName!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(20)
  phone!: string;

  /** ISO date YYYY-MM-DD */
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: "dateOfBirth must be ISO date YYYY-MM-DD",
  })
  dateOfBirth?: string;

  @IsEnum(GenderField)
  gender!: GenderField;

  @IsString()
  @MinLength(8)
  password!: string;
}

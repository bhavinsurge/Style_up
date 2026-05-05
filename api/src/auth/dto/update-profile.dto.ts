import { IsEnum, IsOptional, IsString, Matches, MaxLength, MinLength } from "class-validator";

import { GenderField } from "../types/profile-enums";

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  userName?: string;

  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(20)
  phone?: string;

  /** ISO date YYYY-MM-DD */
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: "dateOfBirth must be ISO date YYYY-MM-DD",
  })
  dateOfBirth?: string;

  @IsOptional()
  @IsEnum(GenderField)
  gender?: GenderField;
}

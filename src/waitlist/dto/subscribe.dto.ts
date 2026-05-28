import { IsEmail, IsOptional, IsString, MaxLength } from 'class-validator';

export class SubscribeDto {
  @IsEmail()
  @MaxLength(254)
  email!: string;

  /** Optional acquisition source / referrer tag. */
  @IsOptional()
  @IsString()
  @MaxLength(64)
  ref?: string;

  /** Optional UI locale (e.g. 'de', 'en'). */
  @IsOptional()
  @IsString()
  @MaxLength(10)
  locale?: string;
}

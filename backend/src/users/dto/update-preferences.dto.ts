import { IsBoolean, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class UpdatePreferencesDto {
  @IsOptional()
  @IsBoolean()
  notificationsEnabled?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  @Matches(/^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)*$/, { message: 'timezone must be a valid IANA time zone name' })
  timezone?: string;
}

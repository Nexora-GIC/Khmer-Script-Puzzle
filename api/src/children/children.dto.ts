import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, Length, Matches } from 'class-validator';
import { Trim } from '../common/validation';

const AVATAR = /^[a-z0-9-]{1,40}$/;

export class ChildDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  classId!: string;

  @ApiProperty({ example: 'Dara' })
  firstName!: string;

  @ApiProperty({ description: 'Avatar id (picture the child taps to start)', example: 'elephant' })
  avatar!: string;

  @ApiProperty({ description: "Parent consent. The child can't play until true." })
  consent!: boolean;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  consentAt!: string | null;

  @ApiProperty({ description: 'A parent code exists (the code itself is only shown once, when made)' })
  hasParentCode!: boolean;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;
}

export class CreateChildDto {
  @ApiProperty({ example: 'Dara', maxLength: 50 })
  @Trim()
  @IsString()
  @Length(1, 50)
  firstName!: string;

  @ApiProperty({ example: 'elephant', pattern: AVATAR.source })
  @IsString()
  @Matches(AVATAR)
  avatar!: string;
}

export class UpdateChildDto {
  @ApiPropertyOptional({ maxLength: 50 })
  @IsOptional()
  @Trim()
  @IsString()
  @Length(1, 50)
  firstName?: string;

  @ApiPropertyOptional({ pattern: AVATAR.source })
  @IsOptional()
  @IsString()
  @Matches(AVATAR)
  avatar?: string;

  @ApiPropertyOptional({ description: 'Teacher records that the parent gave consent (true sets consentAt, false clears it)' })
  @IsOptional()
  @IsBoolean()
  consent?: boolean;
}

export class ParentCodeDto {
  @ApiProperty({ description: 'Give this to the parent. Shown once; making a new one replaces it.', example: 'K7P4QX' })
  code!: string;
}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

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
  @ApiProperty({ example: 'Dara' })
  firstName!: string;

  @ApiProperty({ example: 'elephant' })
  avatar!: string;
}

export class UpdateChildDto {
  @ApiPropertyOptional()
  firstName?: string;

  @ApiPropertyOptional()
  avatar?: string;

  @ApiPropertyOptional({ description: 'Teacher records that the parent gave consent' })
  consent?: boolean;
}

export class ParentCodeDto {
  @ApiProperty({ description: 'Give this to the parent. Shown once; making a new one replaces it.', example: 'K7P4QX' })
  code!: string;
}

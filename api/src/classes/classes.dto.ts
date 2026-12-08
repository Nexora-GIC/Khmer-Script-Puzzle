import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length } from 'class-validator';
import { Trim } from '../common/validation';

export class ClassDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Grade 1A' })
  name!: string;

  @ApiProperty()
  childCount!: number;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;
}

export class CreateClassDto {
  @ApiProperty({ example: 'Grade 1A', maxLength: 60 })
  @Trim()
  @IsString()
  @Length(1, 60)
  name!: string;
}

export class UpdateClassDto {
  @ApiPropertyOptional({ maxLength: 60 })
  @IsOptional()
  @Trim()
  @IsString()
  @Length(1, 60)
  name?: string;
}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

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
  @ApiProperty({ example: 'Grade 1A' })
  name!: string;
}

export class UpdateClassDto {
  @ApiPropertyOptional()
  name?: string;
}

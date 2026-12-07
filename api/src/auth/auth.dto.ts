import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'teacher@school.edu.kh' })
  email!: string;

  @ApiProperty({ minLength: 8 })
  password!: string;

  @ApiProperty({ example: 'Sok Dara' })
  name!: string;
}

export class LoginDto {
  @ApiProperty()
  email!: string;

  @ApiProperty()
  password!: string;
}

export class ParentLoginDto {
  @ApiProperty({ description: 'Code the teacher gave the parent', example: 'K7P4QX' })
  code!: string;
}

export class TeacherDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  name!: string;
}

export class MeDto {
  @ApiProperty({ enum: ['teacher', 'parent'], enumName: 'Role' })
  role!: 'teacher' | 'parent';

  @ApiProperty({ type: TeacherDto, nullable: true, description: 'Set when role = teacher' })
  teacher!: TeacherDto | null;

  @ApiProperty({ type: String, format: 'uuid', nullable: true, description: 'Set when role = parent: the only child they can see' })
  childId!: string | null;
}

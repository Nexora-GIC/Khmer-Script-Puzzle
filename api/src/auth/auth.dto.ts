import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, Length, MaxLength } from 'class-validator';
import { Trim } from '../common/validation';

const Email = () => Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value));

export class RegisterDto {
  @ApiProperty({ example: 'teacher@school.edu.kh' })
  @Email()
  @IsEmail()
  @MaxLength(200)
  email!: string;

  @ApiProperty({ minLength: 8, maxLength: 200 })
  @IsString()
  @Length(8, 200)
  password!: string;

  @ApiProperty({ example: 'Sok Dara', maxLength: 100 })
  @Trim()
  @IsString()
  @Length(1, 100)
  name!: string;
}

export class LoginDto {
  @ApiProperty()
  @Email()
  @IsString()
  @MaxLength(200)
  email!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(200)
  password!: string;
}

export class ParentLoginDto {
  @ApiProperty({ description: 'Code the teacher gave the parent (case, spaces and dashes ignored)', example: 'K7P4QX' })
  @IsString()
  @MaxLength(20)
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

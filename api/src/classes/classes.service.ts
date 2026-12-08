import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Child } from '../children/child.entity';
import { ownedClass } from '../children/ownership';
import { SchoolClass } from './class.entity';
import type { ClassDto, CreateClassDto, UpdateClassDto } from './classes.dto';

@Injectable()
export class ClassesService {
  constructor(private readonly db: DataSource) {}

  async list(teacherId: string): Promise<ClassDto[]> {
    const rows = await this.db
      .getRepository(SchoolClass)
      .createQueryBuilder('k')
      .leftJoin(Child, 'c', 'c.class_id = k.id')
      .select(['k.id AS id', 'k.name AS name', 'k.created_at AS "createdAt"'])
      .addSelect('COUNT(c.id)::int', 'childCount')
      .where('k.teacher_id = :teacherId', { teacherId })
      .groupBy('k.id')
      .orderBy('k.created_at')
      .getRawMany<{ id: string; name: string; createdAt: Date; childCount: number }>();
    return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
  }

  async create(teacherId: string, body: CreateClassDto): Promise<ClassDto> {
    const cls = await this.db.getRepository(SchoolClass).save({ teacherId, name: body.name });
    return toDto(cls, 0);
  }

  async get(teacherId: string, id: string): Promise<ClassDto> {
    const cls = await ownedClass(this.db.manager, teacherId, id);
    return toDto(cls, await this.db.getRepository(Child).countBy({ classId: id }));
  }

  async update(teacherId: string, id: string, body: UpdateClassDto): Promise<ClassDto> {
    const cls = await ownedClass(this.db.manager, teacherId, id);
    if (body.name !== undefined) cls.name = body.name;
    await this.db.getRepository(SchoolClass).save(cls);
    return toDto(cls, await this.db.getRepository(Child).countBy({ classId: id }));
  }
}

const toDto = (k: SchoolClass, childCount: number): ClassDto => ({
  id: k.id,
  name: k.name,
  childCount,
  createdAt: k.createdAt.toISOString(),
});

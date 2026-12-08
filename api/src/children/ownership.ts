import { NotFoundException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { SchoolClass } from '../classes/class.entity';
import { Child } from './child.entity';

// Someone else's class or child → 404, the same as one that doesn't exist.

export async function ownedClass(m: EntityManager, teacherId: string, classId: string): Promise<SchoolClass> {
  const cls = await m.findOneBy(SchoolClass, { id: classId, teacherId });
  if (!cls) throw new NotFoundException('Class not found');
  return cls;
}

export async function ownedChild(m: EntityManager, teacherId: string, childId: string): Promise<Child> {
  const child = await m
    .createQueryBuilder(Child, 'c')
    .innerJoin(SchoolClass, 'k', 'k.id = c.class_id')
    .where('c.id = :childId AND k.teacher_id = :teacherId', { childId, teacherId })
    .getOne();
  if (!child) throw new NotFoundException('Child not found');
  return child;
}

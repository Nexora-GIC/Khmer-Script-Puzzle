import { Injectable } from '@nestjs/common';
import { DataSource, QueryFailedError } from 'typeorm';
import { LoginSession } from '../auth/login-session.entity';
import { newParentCode, secretHash } from '../auth/tokens';
import { newChildState } from '../engine/engine.service';
import { Child } from './child.entity';
import type { ChildDto, CreateChildDto, ParentCodeDto, UpdateChildDto } from './children.dto';
import { ownedChild, ownedClass } from './ownership';

@Injectable()
export class ChildrenService {
  constructor(private readonly db: DataSource) {}

  async list(teacherId: string, classId: string): Promise<ChildDto[]> {
    await ownedClass(this.db.manager, teacherId, classId);
    const children = await this.db.getRepository(Child).find({ where: { classId }, order: { createdAt: 'ASC' } });
    return children.map(toDto);
  }

  async create(teacherId: string, classId: string, body: CreateChildDto): Promise<ChildDto> {
    await ownedClass(this.db.manager, teacherId, classId);
    const child = await this.db.getRepository(Child).save({
      classId,
      firstName: body.firstName,
      avatar: body.avatar,
      consent: false,
      consentAt: null,
      parentCodeHash: null,
      state: newChildState(),
    });
    return toDto(child);
  }

  async update(teacherId: string, id: string, body: UpdateChildDto): Promise<ChildDto> {
    const child = await ownedChild(this.db.manager, teacherId, id);
    if (body.firstName !== undefined) child.firstName = body.firstName;
    if (body.avatar !== undefined) child.avatar = body.avatar;
    if (body.consent !== undefined && body.consent !== child.consent) {
      child.consent = body.consent;
      child.consentAt = body.consent ? new Date() : null;
    }
    await this.db.getRepository(Child).save(child);
    return toDto(child);
  }

  /** Sessions, answers and parent logins go with it (ON DELETE CASCADE). */
  async remove(teacherId: string, id: string): Promise<void> {
    await ownedChild(this.db.manager, teacherId, id);
    await this.db.getRepository(Child).delete({ id });
  }

  /** New code; the old one and any parent logged in with it stop working. */
  async newParentCode(teacherId: string, id: string): Promise<ParentCodeDto> {
    await ownedChild(this.db.manager, teacherId, id);
    for (let tries = 0; ; tries++) {
      const code = newParentCode();
      try {
        await this.db.transaction(async (m) => {
          await m.update(Child, { id }, { parentCodeHash: secretHash(code) });
          await m.delete(LoginSession, { childId: id });
        });
        return { code };
      } catch (err) {
        // Same code as another child (rare): pick another.
        const taken = err instanceof QueryFailedError && (err as { code?: string }).code === '23505';
        if (!taken || tries >= 5) throw err;
      }
    }
  }
}

const toDto = (c: Child): ChildDto => ({
  id: c.id,
  classId: c.classId,
  firstName: c.firstName,
  avatar: c.avatar,
  consent: c.consent,
  consentAt: c.consentAt?.toISOString() ?? null,
  hasParentCode: c.parentCodeHash !== null,
  createdAt: c.createdAt.toISOString(),
});

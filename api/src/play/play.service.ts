import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, IsNull } from 'typeorm';
import { Child } from '../children/child.entity';
import { ownedChild } from '../children/ownership';
import { ContentService } from '../content/content.service';
import { EngineService } from '../engine/engine.service';
import { Attempt } from './attempt.entity';
import type { AttemptResultDto, CreateAttemptDto, SessionDto, StartSessionDto } from './play.dto';
import { toEngineAnswer, toQuestionDto } from './question';
import { Session } from './session.entity';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function requireUuid(value: unknown, name: string): string {
  if (typeof value !== 'string' || !UUID.test(value)) throw new BadRequestException(`${name} must be a UUID`);
  return value;
}

/**
 * Sessions and answers. Every answer: engine judges it → one transaction saves the attempt,
 * the child's new state and the next question. Engine down → 503 and nothing is saved; the web
 * sends the same attemptId again.
 * Only the logged-in teacher's own children: anyone else's child or session → 404.
 */
@Injectable()
export class PlayService {
  constructor(
    private readonly db: DataSource,
    private readonly engine: EngineService,
    private readonly content: ContentService,
  ) {}

  async start(teacherId: string, body: StartSessionDto): Promise<SessionDto> {
    const childId = requireUuid(body?.childId, 'childId');
    if (!body.appVersion) throw new BadRequestException('appVersion is needed');
    const child = await ownedChild(this.db.manager, teacherId, childId);
    if (!child.consent) throw new ForbiddenException('No parent consent yet');

    const { question } = await this.engine.next(child.state);
    const session = await this.db
      .getRepository(Session)
      .save({ childId, appVersion: body.appVersion, currentQuestion: question });
    return { id: session.id, question: toQuestionDto(this.content, question) };
  }

  async end(teacherId: string, id: string): Promise<void> {
    await this.ownedSession(this.db.manager, teacherId, id);
    const res = await this.db
      .getRepository(Session)
      .update({ id, endedAt: IsNull() }, { endedAt: new Date(), currentQuestion: null });
    if (!res.affected) throw new NotFoundException('Session not found or already ended');
  }

  async answer(teacherId: string, body: CreateAttemptDto): Promise<AttemptResultDto> {
    const attemptId = requireUuid(body?.attemptId, 'attemptId');
    const sessionId = requireUuid(body?.sessionId, 'sessionId');

    return this.db.transaction(async (m) => {
      // Lock the session: answers to one session are judged one at a time.
      const session = await m.findOne(Session, { where: { id: sessionId }, lock: { mode: 'pessimistic_write' } });
      if (!session || session.endedAt || !session.currentQuestion) {
        throw new NotFoundException('Session not found or already ended');
      }
      await ownedChild(m, teacherId, session.childId).catch(() => {
        throw new NotFoundException('Session not found or already ended');
      });

      // A retry of an answer already saved: same result, nothing counted twice.
      const saved = await m.findOneBy(Attempt, { id: attemptId });
      if (saved) {
        if (saved.sessionId !== sessionId) throw new BadRequestException('attemptId already used in another session');
        return {
          correct: saved.correct,
          slots: saved.slots.map((s) => ({ slot: s.slot, correct: s.correct })),
          next: toQuestionDto(this.content, session.currentQuestion),
        };
      }

      const child = await m.findOne(Child, { where: { id: session.childId }, lock: { mode: 'pessimistic_write' } });
      if (!child) throw new NotFoundException('Child not found');

      const question = session.currentQuestion;
      const answer = toEngineAnswer(body.answer);
      const res = await this.engine.judge({ attemptId, childState: child.state, question, answer });

      await m.insert(Attempt, {
        id: attemptId,
        sessionId,
        childId: child.id,
        wordId: question.wordId,
        mode: question.mode,
        question,
        answer,
        correct: res.correct,
        slots: res.slots,
        engineVersion: res.versions.engineVersion,
        modelVersion: res.versions.modelVersion,
        contentVersion: res.versions.contentVersion,
      });
      await m.update(Child, { id: child.id }, { state: res.childState });
      await m.update(Session, { id: sessionId }, { currentQuestion: res.next });

      return {
        correct: res.correct,
        slots: res.slots.map((s) => ({ slot: s.slot, correct: s.correct })),
        next: toQuestionDto(this.content, res.next),
      };
    });
  }

  private async ownedSession(m: EntityManager, teacherId: string, id: string): Promise<Session> {
    const session = await m.findOneBy(Session, { id });
    if (!session) throw new NotFoundException('Session not found or already ended');
    await ownedChild(m, teacherId, session.childId).catch(() => {
      throw new NotFoundException('Session not found or already ended');
    });
    return session;
  }
}

import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Child } from '../children/child.entity';
import type { EngineAnswer, EngineSlotResult, Question } from '../engine/engine.service';
import { Session } from './session.entity';

/** One answer, judged by the engine. Never changed after it is saved. */
@Entity('attempts')
@Index('IDX_attempts_child_created', ['childId', 'createdAt'])
export class Attempt {
  /** The attemptId the web made: a retry with the same id hits the primary key and is not saved twice. */
  @PrimaryColumn('uuid', { primaryKeyConstraintName: 'PK_attempts' })
  id!: string;

  @Column('uuid', { name: 'session_id' })
  sessionId!: string;

  @ManyToOne(() => Session, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'session_id', foreignKeyConstraintName: 'FK_attempts_session' })
  session?: Session;

  @Column('uuid', { name: 'child_id' })
  childId!: string;

  @ManyToOne(() => Child, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'child_id', foreignKeyConstraintName: 'FK_attempts_child' })
  child?: Child;

  /** id in words.json (never renamed, so old answers keep pointing to the right word). */
  @Column('text', { name: 'word_id' })
  wordId!: string;

  @Column('text')
  mode!: Question['mode'];

  /** What the child was shown, in the engine's format (word id, blank slots, choices). */
  @Column('jsonb')
  question!: Question;

  /** What the child did, in the engine's format; the strokes for Trace and Write are in here. */
  @Column('jsonb')
  answer!: EngineAnswer;

  @Column('boolean')
  correct!: boolean;

  /** The engine's verdict per blank slot: right piece, given piece, and later trace score / model guesses. */
  @Column('jsonb')
  slots!: EngineSlotResult[];

  /** Versions the engine reported for this answer: proves the rules, model and words did not change mid-trial. */
  @Column('text', { name: 'engine_version' })
  engineVersion!: string;

  /** "missing" when the engine has no model loaded. */
  @Column('text', { name: 'model_version' })
  modelVersion!: string;

  @Column('text', { name: 'content_version' })
  contentVersion!: string;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt!: Date;
}

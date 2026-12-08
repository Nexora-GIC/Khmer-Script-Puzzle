import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Child } from '../children/child.entity';
import type { AnswerDto, QuestionDto, SlotResultDto } from './play.dto';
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
  mode!: QuestionDto['mode'];

  /** What the child was shown. */
  @Column('jsonb')
  question!: QuestionDto;

  /** What the child did; the strokes for Trace and Write are in here. */
  @Column('jsonb')
  answer!: AnswerDto;

  @Column('boolean')
  correct!: boolean;

  /** Right/wrong per blank slot. */
  @Column('jsonb')
  slots!: SlotResultDto[];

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

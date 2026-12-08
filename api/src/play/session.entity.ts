import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Child } from '../children/child.entity';
import type { QuestionDto } from './play.dto';

/** One sitting: a child taps their avatar (start) until they stop (end). */
@Entity('sessions')
@Index('IDX_sessions_child', ['childId'])
export class Session {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'PK_sessions' })
  id!: string;

  @Column('uuid', { name: 'child_id' })
  childId!: string;

  @ManyToOne(() => Child, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'child_id', foreignKeyConstraintName: 'FK_sessions_child' })
  child?: Child;

  /** Web app version, so the trial can show which version each child played. */
  @Column('text', { name: 'app_version' })
  appVersion!: string;

  /** The question waiting for an answer (the web only sends answers). null once ended. */
  @Column('jsonb', { name: 'current_question', nullable: true })
  currentQuestion!: QuestionDto | null;

  @CreateDateColumn({ type: 'timestamptz', name: 'started_at' })
  startedAt!: Date;

  @Column('timestamptz', { name: 'ended_at', nullable: true })
  endedAt!: Date | null;
}

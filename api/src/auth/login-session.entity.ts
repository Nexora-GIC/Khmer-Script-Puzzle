import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Child } from '../children/child.entity';
import { User } from './user.entity';

/**
 * One logged-in browser. The cookie holds a random token; only its hash is stored.
 * Teacher login → user_id. Parent login (code) → child_id. Exactly one is set.
 */
@Entity('login_sessions')
@Check('CHK_login_sessions_one_owner', '(user_id IS NULL) <> (child_id IS NULL)')
@Index('IDX_login_sessions_user', ['userId'])
@Index('IDX_login_sessions_child', ['childId'])
export class LoginSession {
  @PrimaryColumn('text', { name: 'token_hash', primaryKeyConstraintName: 'PK_login_sessions' })
  tokenHash!: string;

  @Column('uuid', { name: 'user_id', nullable: true })
  userId!: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'FK_login_sessions_user' })
  user?: User;

  @Column('uuid', { name: 'child_id', nullable: true })
  childId!: string | null;

  @ManyToOne(() => Child, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'child_id', foreignKeyConstraintName: 'FK_login_sessions_child' })
  child?: Child;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt!: Date;

  @Column('timestamptz', { name: 'expires_at' })
  expiresAt!: Date;
}

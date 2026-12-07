import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { SchoolClass } from '../classes/class.entity';
import type { ChildState } from '../engine/engine.service';

@Entity('children')
@Unique('UQ_children_parent_code_hash', ['parentCodeHash'])
export class Child {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'PK_children' })
  id!: string;

  @Column('uuid', { name: 'class_id' })
  classId!: string;

  @ManyToOne(() => SchoolClass, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'class_id', foreignKeyConstraintName: 'FK_children_class' })
  schoolClass?: SchoolClass;

  @Column('text', { name: 'first_name' })
  firstName!: string;

  @Column('text')
  avatar!: string;

  /** Can't play until true. Exports include consented children only. */
  @Column('boolean', { default: false })
  consent!: boolean;

  @Column('timestamptz', { name: 'consent_at', nullable: true })
  consentAt!: Date | null;

  @Column('text', { name: 'parent_code_hash', nullable: true })
  parentCodeHash!: string | null;

  /** The engine's ChildState, stored as is. New child: newChildState(). */
  @Column('jsonb')
  state!: ChildState;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt!: Date;
}

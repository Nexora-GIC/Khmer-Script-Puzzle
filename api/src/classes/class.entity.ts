import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../auth/user.entity';

/** One teacher's class. ("Class" alone clashes with the TS keyword, hence SchoolClass.) */
@Entity('classes')
export class SchoolClass {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'PK_classes' })
  id!: string;

  @Column('uuid', { name: 'teacher_id' })
  teacherId!: string;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'teacher_id', foreignKeyConstraintName: 'FK_classes_teacher' })
  teacher?: User;

  @Column('text')
  name!: string;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt!: Date;
}

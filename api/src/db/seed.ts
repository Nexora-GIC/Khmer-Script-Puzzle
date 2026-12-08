// Dev sample data: a teacher, a class and 4 children (Chenda has no consent).
//   docker compose exec api npm run seed
// Safe to run again: it adds nothing if the teacher exists, and prints the children either way.
import { hashPassword } from '../auth/password';
import { User } from '../auth/user.entity';
import { Child } from '../children/child.entity';
import { SchoolClass } from '../classes/class.entity';
import { config } from '../config/config';
import { newChildState } from '../engine/engine.service';
import dataSource from './data-source';

const EMAIL = 'teacher@school.edu.kh';
const PASSWORD = 'password';

async function main() {
  if (config.production) throw new Error('seed is for dev only');
  await dataSource.initialize();

  let teacher = await dataSource.getRepository(User).findOneBy({ email: EMAIL });
  if (!teacher) {
    teacher = await dataSource.transaction(async (m) => {
      const t = await m.save(User, { email: EMAIL, passwordHash: await hashPassword(PASSWORD), name: 'Sok Dara' });
      const cls = await m.save(SchoolClass, { teacherId: t.id, name: 'Grade 1A' });
      const kids: [string, string, boolean][] = [
        ['Dara', 'elephant', true],
        ['Sophea', 'rabbit', true],
        ['Vibol', 'tiger', true],
        ['Chenda', 'bird', false],
      ];
      for (const [firstName, avatar, consent] of kids) {
        await m.save(Child, {
          classId: cls.id,
          firstName,
          avatar,
          consent,
          consentAt: consent ? new Date() : null,
          state: newChildState(),
        });
      }
      return t;
    });
    console.log(`Seeded. Teacher login: ${EMAIL} / ${PASSWORD}`);
  } else {
    console.log('Already seeded.');
  }

  const children = await dataSource
    .getRepository(Child)
    .createQueryBuilder('c')
    .innerJoin(SchoolClass, 'k', 'k.id = c.class_id')
    .where('k.teacher_id = :id', { id: teacher.id })
    .orderBy('c.created_at')
    .getMany();
  console.table(children.map((c) => ({ id: c.id, firstName: c.firstName, consent: c.consent })));
  await dataSource.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

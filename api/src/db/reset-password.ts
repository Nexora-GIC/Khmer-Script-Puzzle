// Gives a teacher a new random password and logs them out everywhere (there is no email reset).
//   dev:        docker compose exec api npm run reset-password -- teacher@school.edu.kh
//   production: docker compose exec api npm run reset-password:prod -- teacher@school.edu.kh
import { randomBytes } from 'node:crypto';
import { LoginSession } from '../auth/login-session.entity';
import { hashPassword } from '../auth/password';
import { User } from '../auth/user.entity';
import dataSource from './data-source';

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) throw new Error('usage: npm run reset-password -- <email>');
  await dataSource.initialize();

  const user = await dataSource.getRepository(User).findOneBy({ email });
  if (!user) throw new Error(`no teacher with email ${email}`);
  const password = randomBytes(9).toString('base64url'); // 12 characters
  await dataSource.transaction(async (m) => {
    await m.update(User, { id: user.id }, { passwordHash: await hashPassword(password) });
    await m.delete(LoginSession, { userId: user.id });
  });
  console.log(`New password for ${email}: ${password}`);
  await dataSource.destroy();
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});

// All configuration comes from env (see .env.example). .env is loaded here so both
// the Nest app and the TypeORM CLI see it.
import 'dotenv/config';
import { join } from 'node:path';

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is required`);
  return v;
}

export const config = {
  port: Number(process.env.PORT ?? 3100),
  databaseUrl: required('DATABASE_URL'),
  engineUrl: process.env.ENGINE_URL ?? 'http://localhost:8180',
  engineKey: required('ENGINE_KEY'),
  engineTimeoutMs: 2000,
  production: process.env.NODE_ENV === 'production',
  /** Hashes login tokens and parent codes. Changing it logs everyone out and voids parent codes. */
  sessionSecret: required('SESSION_SECRET'),
  sessionDays: 30,
  /** Proxies in front of the api (load balancer, Caddy), so req.ip is the real client. 0 in dev. */
  trustProxy: Number(process.env.TRUST_PROXY ?? 0),
  /** api/content in dev, /app/content (mounted) in production. */
  contentDir: join(__dirname, '..', '..', 'content'),
};

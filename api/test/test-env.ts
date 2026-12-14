// Tests never touch the dev database: only a database whose name ends in _test.
export function testDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL ?? 'postgresql://app:app@localhost:5433/app_test';
  if (!new URL(url).pathname.endsWith('_test')) {
    throw new Error(`TEST_DATABASE_URL must name a database ending in _test (got ${url})`);
  }
  return url;
}

/** Set before src/config/config.ts is loaded (dotenv does not override these). */
export function setTestEnv(): void {
  process.env.DATABASE_URL = testDatabaseUrl();
  process.env.ENGINE_URL = 'http://127.0.0.1:9'; // never called: tests use FakeEngine
  process.env.ENGINE_KEY = 'test-key';
  process.env.SESSION_SECRET = 'test-secret';
  process.env.TRUST_PROXY = '0';
  process.env.NODE_ENV = 'test';
}

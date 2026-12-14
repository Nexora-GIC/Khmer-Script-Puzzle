import { DataSource } from 'typeorm';
import { testDatabaseUrl } from './test-env';

let ready: Promise<void> | undefined;

/** Create the test database if needed and run the migrations on it (once per test file). */
export function prepareDb(): Promise<void> {
  ready ??= (async () => {
    const url = new URL(testDatabaseUrl());
    const name = url.pathname.slice(1);
    const admin = new URL(url);
    admin.pathname = '/postgres';
    const server = await new DataSource({ type: 'postgres', url: admin.toString() }).initialize();
    const found = await server.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
    if (!found.length) await server.query(`CREATE DATABASE "${name}"`);
    await server.destroy();

    const { dataSourceOptions } = await import('../src/db/data-source');
    const ds = await new DataSource(dataSourceOptions).initialize();
    await ds.runMigrations();
    await ds.destroy();
  })();
  return ready;
}

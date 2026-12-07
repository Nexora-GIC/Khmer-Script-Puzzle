import { join } from 'node:path';
import { DataSource, DataSourceOptions } from 'typeorm';
import { config } from '../config/config';

// One set of options, used by both the Nest app (DbModule) and the TypeORM CLI (migrations).
// Tables: see docs/database (ERD). Each entity lives next to its feature module as *.entity.ts.
export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  url: config.databaseUrl,
  entities: [join(__dirname, '..', '**', '*.entity.{ts,js}')],
  migrations: [join(__dirname, 'migrations', '*.{ts,js}')],
  synchronize: false, // schema changes only through migrations (trial data must stay intact)
  uuidExtension: 'pgcrypto', // ids default to gen_random_uuid() (built into Postgres 13+)
};

export default new DataSource(dataSourceOptions);

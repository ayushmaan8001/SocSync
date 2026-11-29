import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';

const rootEnv = resolve(process.cwd(), '../../.env');
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL is required to apply local migrations.');
if (process.env.NODE_ENV === 'production') {
  throw new Error('The local migration runner cannot be used in production.');
}

const pool = new Pool({ connectionString, connectionTimeoutMillis: 5000 });
try {
  await migrate(drizzle(pool), { migrationsFolder: resolve(process.cwd(), 'drizzle') });
  process.stdout.write('Drizzle migrations applied successfully.\n');
} finally {
  await pool.end();
}

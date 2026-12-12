import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
import { newDb } from 'pg-mem';
import { env } from '../config/env.js';
import { runSeed } from './seedData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const { Pool } = pg;

let poolInstance = null;
let initialized = false;
let activeMode = 'postgres';

function createInMemoryPool() {
  const mem = newDb({ autoCreateForeignKeyIndices: true });
  // Register NOW() / CURRENT_TIMESTAMP helpers if needed
  const pgAdapter = mem.adapters.createPg();
  return new pgAdapter.Pool();
}

export function getDbMode() {
  return activeMode;
}

export async function getPool() {
  if (poolInstance) return poolInstance;

  if (env.useInMemoryDb) {
    activeMode = 'pg-mem (in-memory PostgreSQL)';
    poolInstance = createInMemoryPool();
  } else {
    activeMode = 'postgres';
    const requiresSsl =
      env.databaseUrl.includes('sslmode=require') ||
      env.databaseUrl.includes('render.com') ||
      env.databaseUrl.includes('neon.tech') ||
      env.databaseUrl.includes('supabase');
    poolInstance = new Pool({
      connectionString: env.databaseUrl,
      ssl: requiresSsl ? { rejectUnauthorized: false } : false
    });
  }
  return poolInstance;
}

export async function query(text, params = []) {
  const pool = await getPool();
  return pool.query(text, params);
}

export async function withTransaction(fn) {
  const pool = await getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function initializeDatabase({ seed = env.autoSeedDemo } = {}) {
  if (initialized) return;
  const pool = await getPool();

  const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(schemaSql);

  if (seed) {
    const { rows } = await pool.query('SELECT COUNT(*)::int AS cnt FROM users');
    if (rows[0].cnt === 0) {
      await seedDatabase(pool);
    }
  }
  initialized = true;
}

export async function seedDatabase(poolArg) {
  const pool = poolArg || (await getPool());
  await runSeed(pool);
}

export async function resetInMemoryDatabase() {
  poolInstance = null;
  initialized = false;
  await initializeDatabase({ seed: true });
}

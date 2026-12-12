import { initializeDatabase, seedDatabase, getPool, getDbMode } from './index.js';

const args = process.argv.slice(2);
const shouldSeed = args.includes('--seed');

async function main() {
  try {
    const pool = await getPool();
    await initializeDatabase({ seed: false });
    if (shouldSeed) {
      await seedDatabase(pool);
      console.log(`[db:init] Schema initialized and seed data loaded (${getDbMode()}).`);
    } else {
      console.log(`[db:init] Schema initialized (${getDbMode()}).`);
    }
    process.exit(0);
  } catch (err) {
    console.error('[db:init] Failed:', err);
    process.exit(1);
  }
}

main();

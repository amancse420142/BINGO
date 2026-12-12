import { initializeDatabase } from '../server/src/db/index.js';
import { createApp } from '../server/src/app.js';

const app = createApp();
let initPromise = null;

export default async function handler(req, res) {
  if (!initPromise) {
    initPromise = initializeDatabase({
      seed: process.env.AUTO_SEED_DEMO !== 'false'
    }).catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  await initPromise;
  return app(req, res);
}

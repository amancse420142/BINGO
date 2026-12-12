import { env } from './config/env.js';
import { initializeDatabase, getDbMode } from './db/index.js';
import { createApp } from './app.js';

async function start() {
  await initializeDatabase({ seed: env.autoSeedDemo });
  const app = createApp();

  app.listen(env.port, () => {
    console.log(
      `[GrievanceFlow API] Listening on http://localhost:${env.port} | DB: ${getDbMode()} | LLM: ${env.llmProvider}`
    );
  });
}

start().catch((err) => {
  console.error('[GrievanceFlow API] Fatal startup error:', err);
  process.exit(1);
});

import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'grievanceflow-dev-secret-change-in-prod',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  databaseUrl: process.env.DATABASE_URL || '',
  useInMemoryDb: process.env.USE_INMEMORY_DB === 'true' || !process.env.DATABASE_URL,
  autoSeedDemo: process.env.AUTO_SEED_DEMO !== 'false',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  llmProvider: process.env.LLM_PROVIDER || 'mock',
  openAiApiKey: process.env.OPENAI_API_KEY || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  sttProvider: process.env.STT_PROVIDER || 'webspeech_fallback',
  mapsProvider: process.env.MAPS_PROVIDER || 'civic_geo_fallback'
};

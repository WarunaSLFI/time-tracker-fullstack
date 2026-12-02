import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

// Load the .env file from the project root (one level above /server).
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
dotenv.config({ path: path.join(rootDir, '.env'), quiet: true });

const nodeEnv = process.env.NODE_ENV || 'development';

export const config = {
  port: Number(process.env.PORT) || 3010,
  // Tests use their own database so they never touch real data.
  databaseUrl: nodeEnv === 'test' ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  // Optional: put all API routes under a prefix, e.g. "/api" (used in production).
  apiPrefix: process.env.API_PREFIX || '',
  // Optional: folder with the built React app to serve (used in production).
  staticDir: process.env.STATIC_DIR || '',
  nodeEnv,
};

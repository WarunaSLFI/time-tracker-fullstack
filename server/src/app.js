import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { config } from './config.js';
import healthRouter from './routes/health.js';
import tasksRouter from './routes/tasks.js';
import tagsRouter from './routes/tags.js';
import optionsRouter from './routes/options.js';
import { timestampsRouter, timesForTaskRouter } from './routes/timestamps.js';
import { notFound, errorHandler } from './middleware/errors.js';

// Builds the Express app. Kept separate from server.js so tests can use it
// without starting a real server.
export function createApp() {
  const app = express();

  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json());
  if (config.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  // All API routes live under one router, so they can get a prefix (e.g. /api)
  // when the server also serves the React app.
  const api = express.Router();
  api.use('/health', healthRouter);
  api.use('/tasks', tasksRouter);
  api.use('/tags', tagsRouter);
  api.use('/options', optionsRouter);
  api.use('/timestamps', timestampsRouter);
  api.use('/timesfortask', timesForTaskRouter);
  app.use(config.apiPrefix || '/', api);

  // In production the built React app is served from the same server.
  if (config.staticDir && fs.existsSync(config.staticDir)) {
    app.use(express.static(config.staticDir));
    // Unknown non-API paths (e.g. /summary) load index.html; React Router does the rest.
    app.get('/{*path}', (req, res, next) => {
      if (config.apiPrefix && req.path.startsWith(config.apiPrefix)) return next();
      res.sendFile(path.join(config.staticDir, 'index.html'));
    });
  }

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

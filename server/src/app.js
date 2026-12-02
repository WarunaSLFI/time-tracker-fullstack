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

  app.use('/health', healthRouter);
  app.use('/tasks', tasksRouter);
  app.use('/tags', tagsRouter);
  app.use('/options', optionsRouter);
  app.use('/timestamps', timestampsRouter);
  app.use('/timesfortask', timesForTaskRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

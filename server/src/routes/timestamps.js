import { Router } from 'express';
import * as controller from '../controllers/timestamps.js';

// Start/stop times of tasks: /timestamps
export const timestampsRouter = Router();

timestampsRouter.get('/', controller.list);
timestampsRouter.get('/:id', controller.getOne);
timestampsRouter.post('/', controller.create);
timestampsRouter.put('/:id', controller.replace);
timestampsRouter.patch('/:id', controller.update);
timestampsRouter.delete('/:id', controller.remove);

// Times of one task: /timesfortask/:task and /timesfortask/:task/:type
export const timesForTaskRouter = Router();

timesForTaskRouter.get('/:task', controller.listForTask);
timesForTaskRouter.get('/:task/:type', controller.listForTask);

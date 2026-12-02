import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import { timestampSchema } from '../validation/schemas.js';
import * as controller from '../controllers/timestamps.js';

// Start/stop times of tasks: /timestamps
export const timestampsRouter = Router();

timestampsRouter.get('/', controller.list);
timestampsRouter.get('/:id', controller.getOne);
timestampsRouter.post('/', validateBody(timestampSchema), controller.create);
timestampsRouter.put('/:id', validateBody(timestampSchema), controller.replace);
timestampsRouter.patch('/:id', validateBody(timestampSchema, 'partial'), controller.update);
timestampsRouter.delete('/:id', controller.remove);

// Times of one task: /timesfortask/:task and /timesfortask/:task/:type
export const timesForTaskRouter = Router();

timesForTaskRouter.get('/:task', controller.listForTask);
timesForTaskRouter.get('/:task/:type', controller.listForTask);

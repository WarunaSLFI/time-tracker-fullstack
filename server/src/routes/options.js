import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import { optionsSchema } from '../validation/schemas.js';
import * as controller from '../controllers/options.js';

const router = Router();

// Settings are a single record, so there is no list, create or delete.
router.get('/:id', controller.getOne);
router.put('/:id', validateBody(optionsSchema), controller.replace);
router.patch('/:id', validateBody(optionsSchema, 'partial'), controller.update);

export default router;

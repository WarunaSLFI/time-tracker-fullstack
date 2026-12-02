import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import { taskSchema } from '../validation/schemas.js';
import * as controller from '../controllers/tasks.js';

const router = Router();

router.get('/', controller.list);
router.get('/:id', controller.getOne);
router.post('/', validateBody(taskSchema), controller.create);
router.put('/:id', validateBody(taskSchema), controller.replace);
router.patch('/:id', validateBody(taskSchema, 'partial'), controller.update);
router.delete('/:id', controller.remove);

export default router;

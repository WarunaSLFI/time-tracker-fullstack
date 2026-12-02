import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import { tagSchema } from '../validation/schemas.js';
import * as controller from '../controllers/tags.js';

const router = Router();

router.get('/', controller.list);
router.get('/:id', controller.getOne);
router.post('/', validateBody(tagSchema), controller.create);
router.put('/:id', validateBody(tagSchema), controller.replace);
router.patch('/:id', validateBody(tagSchema, 'partial'), controller.update);
router.delete('/:id', controller.remove);

export default router;

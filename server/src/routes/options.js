import { Router } from 'express';
import * as controller from '../controllers/options.js';

const router = Router();

// Settings are a single record, so there is no list, create or delete.
router.get('/:id', controller.getOne);
router.put('/:id', controller.replace);
router.patch('/:id', controller.update);

export default router;

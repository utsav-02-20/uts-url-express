import { Router } from 'express';
import * as urlController from '../controllers/url.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.post('/', urlController.create);
router.get('/', urlController.list);
router.delete('/:id', urlController.remove);

export default router;

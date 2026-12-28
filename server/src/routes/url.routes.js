import { Router } from 'express';
import * as urlController from '../controllers/url.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { createUrlSchema } from '../schemas/url.schema.js';

const router = Router();

router.use(requireAuth);

router.post('/', rateLimit('create_url', 30, 60), validate(createUrlSchema), urlController.create);
router.get('/', urlController.list);
router.delete('/:id', urlController.remove);

export default router;

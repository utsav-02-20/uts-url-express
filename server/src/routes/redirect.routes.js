import { Router } from 'express';
import * as urlController from '../controllers/url.controller.js';

const router = Router();

router.get('/:code', urlController.redirect);

export default router;

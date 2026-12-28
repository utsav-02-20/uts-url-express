import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { loginSchema, registerSchema } from '../schemas/auth.schema.js';

const router = Router();

router.post('/register', rateLimit('register', 10, 60), validate(registerSchema), authController.register);
router.post('/login', rateLimit('login', 10, 60), validate(loginSchema), authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);

export default router;

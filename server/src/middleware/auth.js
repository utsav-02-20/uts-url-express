import { verifyAccess } from '../services/auth.service.js';
import { AppError } from '../utils/AppError.js';

export function requireAuth(req, _res, next) {
  const header = req.get('authorization');
  if (!header || !header.startsWith('Bearer ')) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Missing Bearer access token'));
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Missing Bearer access token'));
  }

  try {
    const { sub } = verifyAccess(token);
    req.userId = sub;
    next();
  } catch (err) {
    next(err);
  }
}

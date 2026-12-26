import { env } from '../config/env.js';
import * as urlService from '../services/url.service.js';

export async function create(req, res) {
  const userId = req.userId ?? env.TEMP_USER_ID;
  const { longUrl, expiresAt } = req.body ?? {};
  const result = await urlService.createUrl(userId, longUrl, expiresAt);
  res.status(201).json(result);
}

export async function redirect(req, res) {
  const longUrl = await urlService.resolve(req.params.code);
  res.redirect(302, longUrl);
}

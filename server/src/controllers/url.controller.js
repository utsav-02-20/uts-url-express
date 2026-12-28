import * as clickService from '../services/click.service.js';
import * as urlService from '../services/url.service.js';

export async function create(req, res) {
  const { longUrl, expiresAt } = req.body ?? {};
  const result = await urlService.createUrl(req.userId, longUrl, expiresAt);
  res.status(201).json(result);
}

export async function list(req, res) {
  const result = await urlService.listUrls(req.userId, req.query.page);
  res.status(200).json(result);
}

export async function remove(req, res) {
  await urlService.deleteUrl(req.userId, req.params.id);
  res.status(204).end();
}

export async function redirect(req, res) {
  const { code } = req.params;
  const longUrl = await urlService.resolve(code);
  clickService.recordClick(code);
  res.redirect(302, longUrl);
}

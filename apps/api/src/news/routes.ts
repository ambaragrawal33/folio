import { Router } from 'express';
import { z } from 'zod';
import { NewsQuery, NewsDetailQuery, EconomicQuery } from '@folio/shared';
import type { NewsService } from './service.ts';
import type { CacheStore } from '../services/cache.ts';
import { HttpError } from '../utils/http-error.ts';
export function newsRouter(service: NewsService, cache: CacheStore) {
  const router = Router();
  router.use(async (req, res, next) => {
    if (!/^\/news(?:\/|$)/i.test(req.path)) {
      next('router');
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    try {
      const header = req.get('authorization') ?? '';
      if (!header.startsWith('Bearer '))
        throw new HttpError(401, 'AUTH_REQUIRED', 'Sign in to continue.');
      const identity = await service.domain.auth.authenticate(header.slice(7));
      res.locals['identity'] = identity;
      let count: number;
      try {
        count = await cache.increment(
          service.env.CACHE_NAMESPACE +
            ':news-limit:' +
            service.domain.auth.digest(
              identity.user._id.toHexString() + ':' + (req.ip ?? 'unknown'),
              'news-limit',
            ),
          60,
        );
      } catch {
        throw new HttpError(
          503,
          'LIMITER_UNAVAILABLE',
          'Security services are unavailable. Try again shortly.',
        );
      }
      res.setHeader('RateLimit-Limit', 60);
      res.setHeader('RateLimit-Remaining', Math.max(0, 60 - count));
      res.setHeader('RateLimit-Reset', 60);
      if (count > 60) {
        res.setHeader('Retry-After', 60);
        throw new HttpError(429, 'RATE_LIMITED', 'Too many requests. Try again later.');
      }
      if (!['GET', 'HEAD'].includes(req.method))
        throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'News is read-only.');
      const parsed = (
        req.path.replace(/\/$/, '').toLowerCase() === '/news/economic-releases'
          ? EconomicQuery
          : req.path.replace(/\/$/, '').toLowerCase() === '/news'
            ? NewsQuery
            : NewsDetailQuery
      ).safeParse(req.query);
      if (!parsed.success) throw new HttpError(400, 'VALIDATION_ERROR', 'Check the news filters.');
      res.locals['query'] = parsed.data;
      next();
    } catch (error) {
      next(error);
    }
  });
  router.get('/news', async (_req, res) =>
    res.json(await service.page(res.locals['identity'], res.locals['query'])),
  );
  router.get('/news/economic-releases', async (_req, res) =>
    res.json(await service.economic(res.locals['query'])),
  );
  router.get('/news/:articleId', async (req, res) => {
    const id = z.string().safeParse(req.params['articleId']);
    if (!id.success)
      throw new HttpError(404, 'RESOURCE_NOT_FOUND', 'This resource is unavailable.');
    res.json(await service.detail(res.locals['identity'], id.data, res.locals['query']));
  });
  return router;
}

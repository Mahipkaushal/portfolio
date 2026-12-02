/**
 * Build-time content gate. For a static site, middleware runs while each page
 * is prerendered, so this guarantees content is loaded and validated on every
 * build, including pages that don't read content themselves. Any integrity
 * issue fails the build with a list of problems.
 *
 * The result is cached for the build, so the check runs once.
 */
import { defineMiddleware } from 'astro:middleware';
import { content } from '@/lib/content';

export const onRequest = defineMiddleware(async (_context, next) => {
  await content.ready();
  return next();
});

import { Router } from 'express';
import { prisma } from '../../config/prisma.js';
import { primaryClientUrl } from '../../config/env.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

const router = Router();

router.get(
  '/sitemap.xml',
  asyncHandler(async (_req, res) => {
    const base = primaryClientUrl.replace(/\/+$/, '');
    const staticPaths = ['/', '/explore', '/wanted', '/about', '/faq', '/contact', '/safety-tips', '/privacy', '/terms'];

    let books = [];
    try {
      books = await prisma.book.findMany({
        where: { deletedAt: null, status: { in: ['AVAILABLE', 'REQUESTED'] } },
        select: { slug: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
        take: 500,
      });
    } catch {
      books = [];
    }

    const urls = [
      ...staticPaths.map((p) => `<url><loc>${base}${p}</loc><changefreq>daily</changefreq></url>`),
      ...books.map(
        (b) =>
          `<url><loc>${base}/books/${encodeURIComponent(b.slug)}</loc><lastmod>${new Date(
            b.updatedAt
          ).toISOString()}</lastmod><changefreq>weekly</changefreq></url>`
      ),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join(
      '\n'
    )}\n</urlset>`;

    res.header('Content-Type', 'application/xml');
    res.status(200).send(xml);
  })
);

export default router;

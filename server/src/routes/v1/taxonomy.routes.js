import { Router } from 'express';
import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { geocodeAddress, reverseGeocodeCoords } from '../../services/geocode.service.js';

const router = Router();

router.get(
  '/geocode',
  asyncHandler(async (req, res) => {
    const results = await geocodeAddress(req.query.q);
    res.status(200).json({ success: true, data: { results } });
  })
);

router.get(
  '/reverse-geocode',
  asyncHandler(async (req, res) => {
    const location = await reverseGeocodeCoords(req.query.lat, req.query.lng);
    res.status(200).json({ success: true, data: { location } });
  })
);

router.get(
  '/locations',
  asyncHandler(async (_req, res) => {
    const locations = await prisma.location.findMany({
      where: { isActive: true },
      orderBy: [{ city: 'asc' }],
      select: { id: true, city: true, state: true, country: true },
    });
    res.status(200).json({ success: true, data: { locations } });
  })
);

router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }],
      include: {
        subjects: {
          where: { isActive: true },
          orderBy: { name: 'asc' },
          select: { id: true, name: true, slug: true },
        },
      },
    });
    res.status(200).json({ success: true, data: { categories } });
  })
);

export default router;

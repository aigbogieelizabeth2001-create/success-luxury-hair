import { Router } from 'express';
import { prisma } from '../db';

export const servicesRouter = Router();

// GET /api/services: the active booking services, in order. Prices are in kobo.
servicesRouter.get('/', async (_req, res, next) => {
  try {
    const services = await prisma.service.findMany({ where: { active: true }, orderBy: { sortOrder: 'asc' } });
    res.json({
      data: services.map((s) => ({
        id: s.slug,
        name: s.name,
        description: s.description,
        priceKobo: s.priceKobo,
        durationMinutes: s.durationMinutes,
      })),
    });
  } catch (err) {
    next(err);
  }
});

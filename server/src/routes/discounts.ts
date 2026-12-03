import { Router } from 'express';
import { prisma } from '../db';

export const discountsRouter = Router();

// GET /api/discounts/:code: checks a code before the customer applies it.
discountsRouter.get('/:code', async (req, res, next) => {
  try {
    const code = await prisma.discountCode.findUnique({ where: { code: req.params.code.toUpperCase() } });
    const expired = !!code?.expiresAt && code.expiresAt < new Date();
    const usedUp = !!code && code.usageLimit !== null && code.usedCount >= code.usageLimit;
    if (!code || !code.active || expired || usedUp) {
      res.status(404).json({ error: 'That code is not valid' });
      return;
    }
    res.json({ data: { code: code.code, percentOff: code.percentOff } });
  } catch (err) {
    next(err);
  }
});

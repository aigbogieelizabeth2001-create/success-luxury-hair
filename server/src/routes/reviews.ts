import { Router } from 'express';
import { z } from 'zod';
import { Prisma } from '../generated/prisma/client';
import { prisma } from '../db';

export const reviewsRouter = Router();

const reviewInput = z.object({
  orderNumber: z.string().trim().min(1, 'Enter your order number'),
  email: z.string().trim().email('Enter the email used for the order'),
  productSlug: z.string().min(1, 'Choose a product'),
  rating: z.number({ message: 'Choose a rating from 1 to 5' }).int().min(1).max(5),
  authorName: z.string().trim().min(2, 'Enter your name'),
  body: z.string().trim().min(10, 'Tell us a little more (at least 10 characters)').max(1000),
});

// POST /api/reviews: a customer reviews a product from a delivered order. It waits for approval.
reviewsRouter.post('/', async (req, res, next) => {
  const parsed = reviewInput.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Check your review' });
    return;
  }
  const d = parsed.data;
  try {
    const order = await prisma.order.findUnique({ where: { orderNumber: d.orderNumber }, include: { items: true } });
    // Only the customer who placed the order, using the same email, can review it.
    if (!order || order.customerEmail.toLowerCase() !== d.email.toLowerCase()) {
      res.status(404).json({ error: 'We could not find that order for this email.' });
      return;
    }
    if (order.status !== 'DELIVERED') {
      res.status(403).json({ error: 'You can review a product once it has been delivered.' });
      return;
    }
    const product = await prisma.product.findUnique({ where: { slug: d.productSlug } });
    if (!product || !order.items.some((i) => i.productId === product.id)) {
      res.status(400).json({ error: 'That product is not in this order.' });
      return;
    }
    await prisma.review.create({
      data: {
        productId: product.id,
        orderNumber: order.orderNumber,
        customerEmail: order.customerEmail,
        authorName: d.authorName,
        rating: d.rating,
        body: d.body,
        approved: false,
      },
    });
    res.status(201).json({ data: { message: 'Thank you. Your review will appear once we have checked it.' } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      res.status(409).json({ error: 'You have already reviewed this product for this order.' });
      return;
    }
    next(err);
  }
});

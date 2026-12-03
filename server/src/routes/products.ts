import { Router } from 'express';
import { prisma } from '../db';

export const productsRouter = Router();

// GET /api/products: all active products, newest first. Prices are in kobo.
productsRouter.get('/', async (_req, res, next) => {
  try {
    const products = await prisma.product.findMany({
      where: { status: 'ACTIVE' },
      include: { category: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json({
      data: products.map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        category: p.category.name,
        texture: p.texture,
        lengthInches: p.lengthInches,
        priceKobo: p.priceKobo,
        compareAtKobo: p.compareAtKobo,
        stock: p.stock,
        isFeatured: p.isFeatured,
        isBestSeller: p.isBestSeller,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/:slug: one active product. Returns 404 if it doesn't exist.
productsRouter.get('/:slug', async (req, res, next) => {
  try {
    const p = await prisma.product.findFirst({
      where: { slug: req.params.slug, status: 'ACTIVE' },
      include: { category: true },
    });
    if (!p) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    res.json({
      data: {
        id: p.id,
        slug: p.slug,
        name: p.name,
        description: p.description,
        category: p.category.name,
        texture: p.texture,
        lengthInches: p.lengthInches,
        priceKobo: p.priceKobo,
        compareAtKobo: p.compareAtKobo,
        stock: p.stock,
        isFeatured: p.isFeatured,
        isBestSeller: p.isBestSeller,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/:slug/reviews: approved reviews and the average rating.
productsRouter.get('/:slug/reviews', async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({ where: { slug: req.params.slug } });
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    const reviews = await prisma.review.findMany({
      where: { productId: product.id, approved: true },
      orderBy: { createdAt: 'desc' },
    });
    const count = reviews.length;
    const average = count ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / count) * 10) / 10 : null;
    res.json({
      data: {
        average,
        count,
        reviews: reviews.map((r) => ({ id: r.id, authorName: r.authorName, rating: r.rating, body: r.body, createdAt: r.createdAt })),
      },
    });
  } catch (err) {
    next(err);
  }
});

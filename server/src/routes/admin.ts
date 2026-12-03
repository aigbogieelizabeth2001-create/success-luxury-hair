import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { Prisma } from '../generated/prisma/client';
import { prisma } from '../db';
import { requireAdminToken } from '../auth';
import { orderStatusEmail, sendEmail } from '../email';

export const adminRouter = Router();

// Only signed-in admins (a session token from /api/auth/admin/login) can use these routes.
function requireAdmin(req: Request, res: Response, next: NextFunction) {
  requireAdminToken(req, res, next);
}
adminRouter.use(requireAdmin);

const ORDER_STATUSES = ['PENDING_PAYMENT', 'PAYMENT_CONFIRMED', 'PACKED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'] as const;
const BOOKING_STATUSES = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'] as const;

// GET /api/admin/orders: the 100 most recent orders, with their items.
adminRouter.get('/orders', async (_req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { items: true },
    });
    res.json({
      data: orders.map((o) => ({
        orderNumber: o.orderNumber,
        customerName: o.customerName,
        customerPhone: o.customerPhone,
        customerEmail: o.customerEmail,
        deliveryMethod: o.deliveryMethod,
        deliveryAddress: o.deliveryAddress,
        deliveryState: o.deliveryState,
        deliveryCity: o.deliveryCity,
        totalKobo: o.totalKobo,
        status: o.status,
        createdAt: o.createdAt,
        items: o.items.map((i) => ({ name: i.productName, quantity: i.quantity, unitKobo: i.unitKobo })),
      })),
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/orders/:orderNumber: change the order status.
adminRouter.patch('/orders/:orderNumber', async (req, res, next) => {
  const parsed = z.object({ status: z.enum(ORDER_STATUSES) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Choose a valid status' });
    return;
  }
  try {
    const order = await prisma.order.update({
      where: { orderNumber: req.params.orderNumber },
      data: { status: parsed.data.status },
    });
    // Confirming the transfer also marks the payment as confirmed.
    if (parsed.data.status === 'PAYMENT_CONFIRMED') {
      await prisma.payment.updateMany({
        where: { orderId: order.id, status: 'PENDING' },
        data: { status: 'CONFIRMED', confirmedAt: new Date() },
      });
    }
    // Tell the customer about the new status. Sent in the background.
    await sendEmail(order.customerEmail, `Order ${order.orderNumber}: ${order.status}`, orderStatusEmail(order, { PENDING_PAYMENT: 'Awaiting transfer', PAYMENT_CONFIRMED: 'Transfer confirmed', PACKED: 'Packed', OUT_FOR_DELIVERY: 'Out for delivery', DELIVERED: 'Delivered', CANCELLED: 'Cancelled' }[order.status] ?? order.status));
    res.json({ data: { orderNumber: order.orderNumber, status: order.status } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    next(err);
  }
});

// GET /api/admin/bookings: the 200 soonest bookings, with the service name.
adminRouter.get('/bookings', async (_req, res, next) => {
  try {
    const bookings = await prisma.booking.findMany({
      orderBy: { startsAt: 'asc' },
      take: 200,
      include: { service: true },
    });
    res.json({
      data: bookings.map((b) => ({
        bookingNumber: b.bookingNumber,
        customerName: b.customerName,
        customerPhone: b.customerPhone,
        service: b.service.name,
        startsAt: b.startsAt,
        priceKobo: b.priceKobo,
        notes: b.notes,
        status: b.status,
        createdAt: b.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/bookings/:bookingNumber: change the booking status.
adminRouter.patch('/bookings/:bookingNumber', async (req, res, next) => {
  const parsed = z.object({ status: z.enum(BOOKING_STATUSES) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Choose a valid status' });
    return;
  }
  try {
    const booking = await prisma.booking.update({
      where: { bookingNumber: req.params.bookingNumber },
      data: { status: parsed.data.status },
    });
    // Tell the customer about the booking's new status, if we have their email.
    if (booking.customerEmail) {
      await sendEmail(booking.customerEmail, `Booking ${booking.bookingNumber}: ${booking.status}`, `<p>Hello ${booking.customerName.replace(/[<>&]/g, '')},</p><p>Your booking <strong>${booking.bookingNumber}</strong> is now: <strong>${booking.status.toLowerCase()}</strong>.</p><p>Success Luxury Hair</p>`);
    }
    res.json({ data: { bookingNumber: booking.bookingNumber, status: booking.status } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }
    next(err);
  }
});

// GET /api/admin/reviews: all reviews, waiting ones first.
adminRouter.get('/reviews', async (_req, res, next) => {
  try {
    const reviews = await prisma.review.findMany({
      orderBy: [{ approved: 'asc' }, { createdAt: 'desc' }],
      take: 200,
      include: { product: true },
    });
    res.json({
      data: reviews.map((r) => ({
        id: r.id,
        product: r.product.name,
        authorName: r.authorName,
        customerEmail: r.customerEmail,
        orderNumber: r.orderNumber,
        rating: r.rating,
        body: r.body,
        approved: r.approved,
        createdAt: r.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/reviews/:id: approve or hide a review.
adminRouter.patch('/reviews/:id', async (req, res, next) => {
  const parsed = z.object({ approved: z.boolean() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Choose approve or hide' });
    return;
  }
  try {
    const review = await prisma.review.update({ where: { id: req.params.id }, data: { approved: parsed.data.approved } });
    res.json({ data: { id: review.id, approved: review.approved } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      res.status(404).json({ error: 'Review not found' });
      return;
    }
    next(err);
  }
});

// ---- Products ----

const productFields = z.object({
  name: z.string().trim().min(2, 'Enter a product name'),
  category: z.string().min(1, 'Choose a category'),
  texture: z.string().trim().max(60).nullable().optional(),
  lengthInches: z.number().int().min(1).max(60).nullable().optional(),
  priceKobo: z.number().int().min(1, 'Enter a price'),
  compareAtKobo: z.number().int().min(1).nullable().optional(),
  stock: z.number().int().min(0, 'Stock must be 0 or more'),
  isFeatured: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
  description: z.string().trim().max(2000).nullable().optional(),
});

// Makes a web address from a name, adding a number if it is already used.
async function uniqueSlug(name: string): Promise<string> {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'product';
  let slug = base;
  let n = 2;
  while (await prisma.product.findUnique({ where: { slug } })) {
    slug = `${base}-${n++}`;
  }
  return slug;
}

// GET /api/admin/products: every product, including archived ones.
adminRouter.get('/products', async (_req, res, next) => {
  try {
    const products = await prisma.product.findMany({ include: { category: true }, orderBy: { createdAt: 'desc' } });
    res.json({
      data: products.map((p) => ({
        slug: p.slug,
        name: p.name,
        description: p.description,
        category: p.category.name,
        texture: p.texture,
        lengthInches: p.lengthInches,
        priceKobo: p.priceKobo,
        compareAtKobo: p.compareAtKobo,
        stock: p.stock,
        status: p.status,
        isFeatured: p.isFeatured,
        isBestSeller: p.isBestSeller,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/products: add a product.
adminRouter.post('/products', async (req, res, next) => {
  const parsed = productFields.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Check the product details' });
    return;
  }
  const d = parsed.data;
  try {
    const category = await prisma.category.findUnique({ where: { name: d.category } });
    if (!category) {
      res.status(400).json({ error: 'Choose a valid category' });
      return;
    }
    const product = await prisma.product.create({
      data: {
        name: d.name,
        slug: await uniqueSlug(d.name),
        description: d.description ?? '',
        categoryId: category.id,
        texture: d.texture || null,
        lengthInches: d.lengthInches ?? null,
        priceKobo: d.priceKobo,
        compareAtKobo: d.compareAtKobo && d.compareAtKobo > d.priceKobo ? d.compareAtKobo : null,
        stock: d.stock,
        isFeatured: d.isFeatured ?? false,
        isBestSeller: d.isBestSeller ?? false,
      },
    });
    res.status(201).json({ data: { slug: product.slug } });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/products/:slug: change a product, or archive / restore it.
adminRouter.patch('/products/:slug', async (req, res, next) => {
  const parsed = productFields.partial().extend({ status: z.enum(['ACTIVE', 'ARCHIVED']).optional() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Check the product details' });
    return;
  }
  const d = parsed.data;
  try {
    const update: Prisma.ProductUpdateInput = {};
    if (d.name !== undefined) update.name = d.name;
    if (d.description !== undefined) update.description = d.description ?? '';
    if (d.texture !== undefined) update.texture = d.texture || null;
    if (d.lengthInches !== undefined) update.lengthInches = d.lengthInches;
    if (d.priceKobo !== undefined) update.priceKobo = d.priceKobo;
    if (d.compareAtKobo !== undefined) update.compareAtKobo = d.compareAtKobo ?? null;
    if (d.stock !== undefined) update.stock = d.stock;
    if (d.isFeatured !== undefined) update.isFeatured = d.isFeatured;
    if (d.isBestSeller !== undefined) update.isBestSeller = d.isBestSeller;
    if (d.status !== undefined) update.status = d.status;
    if (d.category !== undefined) {
      const category = await prisma.category.findUnique({ where: { name: d.category } });
      if (!category) {
        res.status(400).json({ error: 'Choose a valid category' });
        return;
      }
      update.category = { connect: { id: category.id } };
    }
    const product = await prisma.product.update({ where: { slug: req.params.slug }, data: update });
    res.json({ data: { slug: product.slug, status: product.status } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    next(err);
  }
});

// DELETE /api/admin/products/:slug: delete a product that has never been ordered.
adminRouter.delete('/products/:slug', async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({ where: { slug: req.params.slug } });
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    const ordered = await prisma.orderItem.count({ where: { productId: product.id } });
    if (ordered > 0) {
      res.status(409).json({ error: 'This product has been ordered, so it cannot be deleted. Archive it instead.' });
      return;
    }
    await prisma.cartItem.deleteMany({ where: { productId: product.id } });
    await prisma.product.delete({ where: { id: product.id } });
    res.json({ data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});

// ---- Services ----

// GET /api/admin/services: every service, including hidden ones.
adminRouter.get('/services', async (_req, res, next) => {
  try {
    const services = await prisma.service.findMany({ orderBy: { sortOrder: 'asc' } });
    res.json({
      data: services.map((s) => ({
        slug: s.slug,
        name: s.name,
        description: s.description,
        priceKobo: s.priceKobo,
        active: s.active,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/services/:slug: change a service's price, name, description or whether it shows.
adminRouter.patch('/services/:slug', async (req, res, next) => {
  const parsed = z.object({
    priceKobo: z.number().int().min(1, 'Enter a price').optional(),
    name: z.string().trim().min(2).optional(),
    description: z.string().trim().max(300).optional(),
    active: z.boolean().optional(),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Check the service details' });
    return;
  }
  try {
    const service = await prisma.service.update({ where: { slug: req.params.slug }, data: parsed.data });
    res.json({ data: { slug: service.slug, priceKobo: service.priceKobo, active: service.active } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      res.status(404).json({ error: 'Service not found' });
      return;
    }
    next(err);
  }
});

// ---- Discount codes ----

// GET /api/admin/discounts: every code and how often it has been used.
adminRouter.get('/discounts', async (_req, res, next) => {
  try {
    const codes = await prisma.discountCode.findMany({ orderBy: { createdAt: 'desc' } });
    res.json({ data: codes.map((c) => ({ code: c.code, percentOff: c.percentOff, active: c.active, usedCount: c.usedCount, usageLimit: c.usageLimit, expiresAt: c.expiresAt })) });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/discounts: add a code.
adminRouter.post('/discounts', async (req, res, next) => {
  const parsed = z.object({
    code: z.string().trim().min(3, 'Enter a code of at least 3 letters or numbers').max(20).regex(/^[A-Za-z0-9]+$/, 'Use only letters and numbers'),
    percentOff: z.number().int().min(1, 'Enter a percentage from 1 to 100').max(100, 'Enter a percentage from 1 to 100'),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Check the code details' });
    return;
  }
  try {
    const code = await prisma.discountCode.create({
      data: { code: parsed.data.code.toUpperCase(), percentOff: parsed.data.percentOff, active: true },
    });
    res.status(201).json({ data: { code: code.code } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      res.status(409).json({ error: 'That code already exists' });
      return;
    }
    next(err);
  }
});

// PATCH /api/admin/discounts/:code: turn a code on or off.
adminRouter.patch('/discounts/:code', async (req, res, next) => {
  const parsed = z.object({ active: z.boolean() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Choose on or off' });
    return;
  }
  try {
    const code = await prisma.discountCode.update({
      where: { code: req.params.code.toUpperCase() },
      data: { active: parsed.data.active },
    });
    res.json({ data: { code: code.code, active: code.active } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      res.status(404).json({ error: 'Code not found' });
      return;
    }
    next(err);
  }
});

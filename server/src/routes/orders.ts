import { Router } from 'express';
import { z } from 'zod';
import { Prisma, type DeliveryMethod } from '../generated/prisma/client';
import { prisma } from '../db';
import { orderPlacedEmail, sendEmail } from '../email';

export const ordersRouter = Router();

// Delivery fees in kobo. Placeholders until the owner confirms the rates.
const DELIVERY_FEE_KOBO: Record<DeliveryMethod, number> = {
  PICKUP: 0,
  STANDARD: 300000,
  EXPRESS: 600000,
};

// An error with a status code the customer can understand.
class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const orderInput = z.object({
  items: z.array(z.object({
    productSlug: z.string().min(1),
    quantity: z.number().int({ message: 'Quantity must be a whole number' }).min(1, 'Quantity must be at least 1').max(50, 'You can order up to 50 of one item'),
  })).min(1, 'Your bag is empty'),
  delivery: z.object({ method: z.enum(['pickup', 'standard', 'express']) }),
  customer: z.object({
    name: z.string().trim().min(2, 'Enter your full name'),
    phone: z.string().regex(/^\+?\d{10,14}$/, 'Enter a valid phone number'),
    email: z.string().trim().email('Enter a valid email address'),
  }),
  address: z.object({
    line1: z.string().trim().min(3, 'Enter your delivery address'),
    state: z.string().min(2, 'Choose your state'),
    city: z.string().trim().min(2, 'Enter your city'),
  }),
  notes: z.string().trim().max(500).optional(),
  discountCode: z.string().trim().optional(),
});

// POST /api/orders: saves an order. Prices, discounts and stock are all checked on the server.
ordersRouter.post('/', async (req, res, next) => {
  const parsed = orderInput.safeParse({
    ...req.body,
    customer: { ...req.body?.customer, phone: String(req.body?.customer?.phone ?? '').replace(/\s+/g, '') },
  });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Check your details' });
    return;
  }
  const data = parsed.data;
  const method = data.delivery.method.toUpperCase() as DeliveryMethod;

  try {
    const order = await prisma.$transaction(async (tx) => {
      // Load each product from the database, so prices come from the server.
      const products = await tx.product.findMany({
        where: { slug: { in: data.items.map((i) => i.productSlug) }, status: 'ACTIVE' },
      });
      const lines = data.items.map((item) => {
        const product = products.find((p) => p.slug === item.productSlug);
        if (!product) throw new HttpError(400, `Product not found: ${item.productSlug}`);
        if (product.stock < item.quantity) throw new HttpError(409, `Only ${product.stock} left of ${product.name}`);
        return { product, quantity: item.quantity };
      });
      const subtotalKobo = lines.reduce((sum, l) => sum + l.product.priceKobo * l.quantity, 0);

      let discountCodeId: string | null = null;
      let discountKobo = 0;
      if (data.discountCode) {
        const code = await tx.discountCode.findFirst({
          where: { code: data.discountCode.toUpperCase(), active: true },
        });
        if (!code) throw new HttpError(400, 'That discount code is not valid');
        if ((code.expiresAt && code.expiresAt < new Date()) || (code.usageLimit !== null && code.usedCount >= code.usageLimit)) {
          throw new HttpError(400, 'That discount code has expired');
        }
        discountCodeId = code.id;
        discountKobo = Math.round((subtotalKobo * code.percentOff) / 100);
        await tx.discountCode.update({ where: { id: code.id }, data: { usedCount: { increment: 1 } } });
      }

      const deliveryFeeKobo = DELIVERY_FEE_KOBO[method];
      const totalKobo = subtotalKobo - discountKobo + deliveryFeeKobo;

      // Take the stock out, but only if there is still enough.
      for (const l of lines) {
        const updated = await tx.product.updateMany({
          where: { id: l.product.id, stock: { gte: l.quantity } },
          data: { stock: { decrement: l.quantity } },
        });
        if (updated.count === 0) throw new HttpError(409, `Not enough stock of ${l.product.name}`);
      }

      return tx.order.create({
        data: {
          orderNumber: `SLH-${Math.floor(10000 + Math.random() * 90000)}`,
          customerName: data.customer.name,
          customerPhone: data.customer.phone,
          customerEmail: data.customer.email,
          deliveryAddress: data.address.line1,
          deliveryState: data.address.state,
          deliveryCity: data.address.city,
          deliveryMethod: method,
          notes: data.notes || null,
          subtotalKobo,
          discountKobo,
          deliveryFeeKobo,
          totalKobo,
          discountCodeId,
          items: {
            create: lines.map((l) => ({
              productId: l.product.id,
              productName: l.product.name,
              unitKobo: l.product.priceKobo,
              quantity: l.quantity,
            })),
          },
          payments: { create: { method: 'MOBILE_TRANSFER', amountKobo: totalKobo, status: 'PENDING' } },
        },
      });
    });

    // Confirmation email with the bank details. Sent in the background; a failure does not stop the order.
    await sendEmail(order.customerEmail, `Your order ${order.orderNumber}`, orderPlacedEmail(order));
    res.status(201).json({
      data: {
        orderNumber: order.orderNumber,
        subtotalKobo: order.subtotalKobo,
        discountKobo: order.discountKobo,
        deliveryFeeKobo: order.deliveryFeeKobo,
        totalKobo: order.totalKobo,
        status: order.status,
        bank: {
          name: process.env.BANK_NAME ?? '',
          accountName: process.env.BANK_ACCOUNT_NAME ?? '',
          accountNumber: process.env.BANK_ACCOUNT_NUMBER ?? '',
        },
      },
    });
  } catch (err) {
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    next(err);
  }
});

// POST /api/orders/track: a customer checks an order with its number and the email used to order.
ordersRouter.post('/track', async (req, res, next) => {
  const parsed = z.object({
    orderNumber: z.string().trim().min(1, 'Enter your order number'),
    email: z.string().trim().email('Enter the email used for the order'),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Enter your order number and email' });
    return;
  }
  try {
    const order = await prisma.order.findUnique({
      where: { orderNumber: parsed.data.orderNumber.toUpperCase() },
      include: { items: true },
    });
    if (!order || order.customerEmail.toLowerCase() !== parsed.data.email.toLowerCase()) {
      res.status(404).json({ error: 'We could not find that order for this email.' });
      return;
    }
    res.json({
      data: {
        orderNumber: order.orderNumber,
        status: order.status,
        createdAt: order.createdAt,
        totalKobo: order.totalKobo,
        deliveryMethod: order.deliveryMethod,
        deliveryCity: order.deliveryCity,
        deliveryState: order.deliveryState,
        items: order.items.map((i) => ({ name: i.productName, quantity: i.quantity })),
      },
    });
  } catch (err) {
    next(err);
  }
});

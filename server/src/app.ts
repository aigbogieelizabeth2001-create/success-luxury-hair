import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { productsRouter } from './routes/products';
import { bookingsRouter } from './routes/bookings';
import { ordersRouter } from './routes/orders';
import { adminRouter } from './routes/admin';
import { reviewsRouter } from './routes/reviews';
import { servicesRouter } from './routes/services';
import { discountsRouter } from './routes/discounts';
import { authRouter } from './routes/auth';

// Builds the API application. Each feature gets its own router file.
export function createApp() {
  const app = express();
  // Security headers (content rules, clickjacking protection, and more).
  app.use(helmet());
  // Only the website's own address may call the API from a browser.
  app.use(cors({ origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173' }));
  // Refuses very large request bodies.
  app.use(express.json({ limit: '100kb' }));

  // Limits how often one visitor can use the public forms, to slow down spam and abuse.
  const formLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many requests. Please wait a few minutes and try again.' } });
  const checkLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 60, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many requests. Please wait a few minutes and try again.' } });
  app.use('/api/bookings', formLimit);
  app.use('/api/orders', formLimit);
  app.use('/api/reviews', formLimit);
  app.use('/api/discounts', checkLimit);

  // Health check: confirms the server is running.
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'success-luxury-hair-api' });
  });

  app.use('/api/products', productsRouter);
  app.use('/api/bookings', bookingsRouter);
  app.use('/api/orders', ordersRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/reviews', reviewsRouter);
  app.use('/api/services', servicesRouter);
  app.use('/api/discounts', discountsRouter);
  app.use('/api/auth', authRouter);

  // Catches errors from any route and returns a safe message.
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  });

  return app;
}

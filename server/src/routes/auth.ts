import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { prisma } from '../db';
import { signAdminToken } from '../auth';

export const authRouter = Router();

// Stops repeated guessing of passwords: 10 attempts per 15 minutes.
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, message: { error: 'Too many sign-in attempts. Please wait 15 minutes.' } });

// POST /api/auth/admin/login: an admin signs in with email and password.
authRouter.post('/admin/login', loginLimit, async (req, res, next) => {
  const parsed = z.object({
    email: z.string().trim().email('Enter a valid email address'),
    password: z.string().min(1, 'Enter your password'),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Enter your email and password' });
    return;
  }
  try {
    const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
    const ok = !!user && user.role === 'ADMIN' && !!user.passwordHash && (await bcrypt.compare(parsed.data.password, user.passwordHash));
    if (!ok) {
      res.status(401).json({ error: 'Email or password is not correct' });
      return;
    }
    res.json({ data: { token: signAdminToken(user.id), email: user.email, name: user.name } });
  } catch (err) {
    next(err);
  }
});

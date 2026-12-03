import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';

// Admin sessions last 8 hours. The secret comes from .env (JWT_SECRET).
export function signAdminToken(userId: string): string {
  return jwt.sign({ sub: userId, role: 'ADMIN' }, process.env.JWT_SECRET ?? '', { expiresIn: '8h' });
}

// Lets a request through only if it carries a valid admin session token.
export function requireAdminToken(req: Request, res: Response, next: NextFunction) {
  const header = req.header('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET ?? '') as { role?: string };
    if (payload.role === 'ADMIN') {
      next();
      return;
    }
  } catch {
    // invalid or expired token: fall through to the refusal below
  }
  res.status(401).json({ error: 'Admin sign-in required' });
}

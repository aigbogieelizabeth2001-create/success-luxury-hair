import { Router } from 'express';
import { z } from 'zod';
import { Prisma } from '../generated/prisma/client';
import { prisma } from '../db';
import { sendEmail } from '../email';

export const bookingsRouter = Router();

// Shows a 24-hour time such as 13:30 as 1:30 PM.
function to12h(t: string): string {
  const [h, m] = t.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, '0')} ${suffix}`;
}


// Checks the booking details before anything is saved.
const bookingInput = z.object({
  serviceSlug: z.string().min(1, 'Choose a service'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date'),
  time: z.string().regex(/^\d{2}:\d{2}$/, 'Choose a time'),
  name: z.string().trim().min(2, 'Enter your full name'),
  phone: z.string().regex(/^\+?\d{10,14}$/, 'Enter a valid phone number'),
  email: z.string({ message: 'Enter your email address' }).trim().email('Enter a valid email address'),
  notes: z.string().trim().max(500).optional(),
});

// POST /api/bookings: saves a booking request. The price always comes from the database.
bookingsRouter.post('/', async (req, res, next) => {
  const parsed = bookingInput.safeParse({
    ...req.body,
    phone: String(req.body?.phone ?? '').replace(/\s+/g, ''),
  });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Check your details' });
    return;
  }
  const { serviceSlug, date, time, name, phone, email, notes } = parsed.data;

  try {
    const service = await prisma.service.findFirst({ where: { slug: serviceSlug, active: true } });
    if (!service) {
      res.status(404).json({ error: 'Service not found' });
      return;
    }

    // We are closed on Sundays.
    const [y, m, d] = date.split('-').map(Number);
    if (new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 0) {
      res.status(400).json({ error: 'We are closed on Sundays. Please choose another day.' });
      return;
    }

    // Nigeria time is always UTC+1.
    const startsAt = new Date(`${date}T${time}:00+01:00`);
    if (Number.isNaN(startsAt.getTime()) || startsAt.getTime() < Date.now()) {
      res.status(400).json({ error: 'Choose a future date and time' });
      return;
    }

    const booking = await prisma.booking.create({
      data: {
        bookingNumber: `BK-${Math.floor(100000 + Math.random() * 900000)}`,
        serviceId: service.id,
        customerName: name,
        customerPhone: phone,
        customerEmail: email,
        notes: notes || null,
        startsAt,
        priceKobo: service.priceKobo,
      },
    });

    // Booking request email. Sent in the background.
    await sendEmail(email, `Booking ${booking.bookingNumber} received`, `<p>Hello ${name.replace(/[<>&]/g, '')},</p><p>We have received your booking <strong>${booking.bookingNumber}</strong> for ${service.name} on ${date} at ${to12h(time)}.</p><p>Please transfer ${Math.round(service.priceKobo / 100).toLocaleString('en-NG')} naira to ${process.env.BANK_NAME ?? ''}, ${process.env.BANK_ACCOUNT_NAME ?? ''}, account ${process.env.BANK_ACCOUNT_NUMBER ?? ''}. We confirm your booking once we see the transfer.</p><p>Success Luxury Hair</p>`);
    res.status(201).json({
      data: {
        bookingNumber: booking.bookingNumber,
        service: service.name,
        startsAt: booking.startsAt,
        priceKobo: booking.priceKobo,
        status: booking.status,
      },
    });
  } catch (err) {
    // The database refuses a second booking for the same service and time.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      res.status(409).json({ error: 'That time is already booked. Please choose another time.' });
      return;
    }
    next(err);
  }
});

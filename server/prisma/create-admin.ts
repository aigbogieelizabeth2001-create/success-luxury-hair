// Creates or updates an admin account. Run it yourself in Terminal, for example:
//   npx tsx prisma/create-admin.ts your@email.com 'a long password of your choice'
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import bcrypt from 'bcryptjs';

const [email, password] = process.argv.slice(2);
if (!email || !password || password.length < 10) {
  console.error('Usage: npx tsx prisma/create-admin.ts <email> <password of at least 10 characters>');
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? '' }) });
(async () => {
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.upsert({
    where: { email: email.toLowerCase() },
    update: { passwordHash, role: 'ADMIN' },
    create: { email: email.toLowerCase(), name: 'Admin', passwordHash, role: 'ADMIN' },
  });
  console.log('Admin account ready for:', user.email);
  await prisma.$disconnect();
})();

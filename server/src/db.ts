import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client';

// One shared connection to the database for the whole API.
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL ?? '' });
export const prisma = new PrismaClient({ adapter });

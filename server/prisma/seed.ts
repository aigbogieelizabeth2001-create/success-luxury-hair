// Seeds categories, sample products, booking services and the demo discount code.
// Safe to run more than once. Replace the sample products with your real stock via the admin API later.
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? '' }) });
const naira = (n: number) => n * 100; // store everything in kobo

const categories = [
  { name: 'Bone straight wigs', slug: 'bone-straight-wigs', sortOrder: 1 },
  { name: 'Body wave wigs', slug: 'body-wave-wigs', sortOrder: 2 },
  { name: 'Deep wave wigs', slug: 'deep-wave-wigs', sortOrder: 3 },
  { name: 'Curly wigs', slug: 'curly-wigs', sortOrder: 4 },
  { name: 'Pixie wigs', slug: 'pixie-wigs', sortOrder: 5 },
  { name: 'Closures and frontals', slug: 'closures-and-frontals', sortOrder: 6 },
  { name: 'Hair extensions', slug: 'hair-extensions', sortOrder: 7 },
  { name: 'Hair care accessories', slug: 'hair-care-accessories', sortOrder: 8 },
];

// Sample products. Prices are placeholders in naira; replace with your real stock.
const products = [
  { name: 'Bone Straight 24" Lace Front', slug: 'bone-straight-24-lace-front', category: 'bone-straight-wigs', texture: 'Straight', lengthInches: 24, priceNaira: 380000, stock: 4, isFeatured: true, isBestSeller: true },
  { name: 'Body Wave 20" HD Lace Wig', slug: 'body-wave-20-hd-lace', category: 'body-wave-wigs', texture: 'Body wave', lengthInches: 20, priceNaira: 290000, stock: 9, isBestSeller: true },
  { name: 'Deep Wave 28" (300g) with 5x5 Closure', slug: 'deep-wave-18-frontal', category: 'deep-wave-wigs', texture: 'Deep wave', lengthInches: 28, priceNaira: 530000, stock: 6, isFeatured: true },
  { name: 'Pixel Curls 16" (200g) with 5x5 Closure', slug: 'water-wave-14-bundle', category: 'hair-extensions', texture: 'Pixel curls', lengthInches: 16, priceNaira: 230000, stock: 12 },
  { name: 'Bone Straight 12" with 2x6 Closure', slug: 'curly-bob-12-closure', category: 'bone-straight-wigs', texture: 'Straight', lengthInches: 12, priceNaira: 130000, stock: 0 },
  { name: 'Bouncy Curls Unit 14" (300g) with 5x5 Closure', slug: 'kinky-straight-16-frontal', category: 'closures-and-frontals', texture: 'Bouncy curls', lengthInches: 14, priceNaira: 175000, stock: 3 },
  { name: 'Pixie Cut Human Hair Wig', slug: 'pixie-cut-human-hair', category: 'pixie-wigs', texture: 'Pixie', lengthInches: 8, priceNaira: 65000, stock: 3 },
  { name: '5x5 Closure 14"', slug: '5x5-hd-closure', category: 'closures-and-frontals', texture: 'Straight', lengthInches: 14, priceNaira: 65000, stock: 15, isBestSeller: true },
  { name: 'Full HD Frontal 13x6 16"', slug: 'full-hd-frontal-13x6-16', category: 'closures-and-frontals', lengthInches: 16, priceNaira: 95000, stock: 5 },
  { name: 'Edge Brush & Silk Scarf Set', slug: 'edge-brush-silk-scarf-set', category: 'hair-care-accessories', priceNaira: 8500, stock: 30 },
];

// Booking services with the prices the owner gave.
const services = [
  { name: 'Bone straight 6–14 inches', slug: 'bone-straight-6-14', description: 'Sleek straight, 6 to 14 inches', priceNaira: 7000, sortOrder: 1 },
  { name: 'Bone straight 16–30 inches', slug: 'bone-straight-16-30', description: 'Sleek straight, 16 to 30 inches', priceNaira: 10000, sortOrder: 2 },
  { name: 'Pixel curls / deep wave 6–16 inches', slug: 'pixel-deep-wave-6-16', description: 'Pixel curls or deep wave, 6 to 16 inches', priceNaira: 7000, sortOrder: 3 },
  { name: 'Pixel curls / deep wave 18–30 inches', slug: 'pixel-deep-wave-18-30', description: 'Pixel curls or deep wave, 18 to 30 inches', priceNaira: 10000, sortOrder: 4 },
  { name: 'Revamping of hairs with frontal', slug: 'revamping-with-frontal', description: 'Revamping of hair with a frontal', priceNaira: 12000, sortOrder: 5 },
  { name: 'Wigging', slug: 'wigging', description: 'Wig service', priceNaira: 6000, sortOrder: 6 },
  { name: 'Hair washing', slug: 'hair-washing', description: 'Wash, condition and blow-dry', priceNaira: 2000, sortOrder: 7 },
  { name: 'Cornrows', slug: 'cornrows', description: 'Neat, flat cornrows', priceNaira: 2000, sortOrder: 8 },
  { name: 'Ponytail', slug: 'ponytail', description: 'Styled ponytail', priceNaira: 8000, sortOrder: 9 },
  { name: '5x5 closure installation', slug: '5x5-closure-installation', description: 'Install and style your closure', priceNaira: 15000, sortOrder: 10 },
  { name: 'Full frontal installation', slug: 'full-frontal-installation', description: 'Full frontal install and style', priceNaira: 25000, sortOrder: 11 },
];

async function main() {
  for (const c of categories) {
    await prisma.category.upsert({ where: { slug: c.slug }, update: { name: c.name, sortOrder: c.sortOrder }, create: c });
  }

  for (const p of products) {
    const category = await prisma.category.findUniqueOrThrow({ where: { slug: p.category } });
    const data = {
      name: p.name,
      categoryId: category.id,
      texture: p.texture ?? null,
      lengthInches: p.lengthInches ?? null,
      priceKobo: naira(p.priceNaira),
      compareAtKobo: (p as { compareNaira?: number }).compareNaira ? naira((p as { compareNaira?: number }).compareNaira ?? 0) : null,
      stock: p.stock,
      isFeatured: p.isFeatured ?? false,
      isBestSeller: p.isBestSeller ?? false,
    };
    await prisma.product.upsert({ where: { slug: p.slug }, update: data, create: { ...data, slug: p.slug } });
  }

  for (const s of services) {
    const data = { name: s.name, description: s.description, priceKobo: naira(s.priceNaira), sortOrder: s.sortOrder, active: true };
    await prisma.service.upsert({ where: { slug: s.slug }, update: data, create: { ...data, slug: s.slug } });
  }

  // Demo discount code only. Replace or remove before going live.
  await prisma.discountCode.upsert({
    where: { code: 'SLH10' },
    update: {},
    create: { code: 'SLH10', percentOff: 10, active: true },
  });

  const counts = {
    categories: await prisma.category.count(),
    products: await prisma.product.count(),
    services: await prisma.service.count(),
    discountCodes: await prisma.discountCode.count(),
  };
  console.log('Seeded:', counts);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());

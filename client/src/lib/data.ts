// Sample catalogue used until the API is connected. Mirrors server/prisma/seed.ts.
// Prices are in kobo, so 185000 naira is 18500000.
import { nairaToKobo } from './format';

export type Product = {
  id: string;
  name: string;
  category: string;
  texture?: string;
  priceKobo: number;
  compareAtKobo?: number;
  stock: number;
  installServiceId?: string;
  bg: string;
  image?: string;
};

export type Service = { id: string; name: string; description: string; priceKobo: number };

export const CATEGORIES = [
  'Bone straight wigs', 'Body wave wigs', 'Deep wave wigs', 'Curly wigs',
  'Pixie wigs', 'Closures and frontals', 'Hair extensions', 'Hair care accessories',
];

export const PRODUCTS: Product[] = [
  { id: 'bone-straight-24-lace-front', image: '/products/bone-straight-24-lace-front.jpg', name: 'Bone Straight 24" Lace Front', category: 'Bone straight wigs', texture: 'Straight', priceKobo: nairaToKobo(380000), stock: 4, installServiceId: 'bone-straight-16-30', bg: 'linear-gradient(160deg,#A88B70,#5A4330)' },
  { id: 'body-wave-20-hd-lace', image: '/products/body-wave-20-hd-lace.jpg', name: 'Body Wave 20" HD Lace Wig', category: 'Body wave wigs', texture: 'Body wave', priceKobo: nairaToKobo(290000), stock: 9, installServiceId: 'revamping-with-frontal', bg: 'linear-gradient(160deg,#C2A58A,#6E5540)' },
  { id: 'deep-wave-18-frontal', image: '/products/deep-wave-18-frontal.jpg', name: 'Deep Wave 28" (300g) with 5x5 Closure', category: 'Deep wave wigs', texture: 'Deep wave', priceKobo: nairaToKobo(530000), stock: 6, installServiceId: 'pixel-deep-wave-18-30', bg: 'linear-gradient(160deg,#B08E6E,#4D3A2A)' },
  { id: 'water-wave-14-bundle', image: '/products/water-wave-14-bundle.jpg', name: 'Pixel Curls 16" (200g) with 5x5 Closure', category: 'Hair extensions', texture: 'Pixel curls', priceKobo: nairaToKobo(230000), stock: 12, bg: 'linear-gradient(160deg,#D6C3A6,#8A7158)' },
  { id: 'curly-bob-12-closure', image: '/products/curly-bob-12-closure.jpg', name: 'Bone Straight 12" with 2x6 Closure', category: 'Bone straight wigs', texture: 'Straight', priceKobo: nairaToKobo(130000), stock: 0, installServiceId: 'bone-straight-6-14', bg: 'linear-gradient(160deg,#9C7C60,#43321F)' },
  { id: 'kinky-straight-16-frontal', image: '/products/kinky-straight-16-frontal.jpg', name: 'Bouncy Curls Unit 14" (300g) with 5x5 Closure', category: 'Closures and frontals', texture: 'Bouncy curls', priceKobo: nairaToKobo(175000), stock: 3, installServiceId: 'revamping-with-frontal', bg: 'linear-gradient(160deg,#B99C7E,#5C4632)' },
  { id: 'pixie-cut-human-hair', image: '/products/pixie-cut-human-hair.jpg', name: 'Pixie Cut Human Hair Wig', category: 'Pixie wigs', texture: 'Pixie', priceKobo: nairaToKobo(65000), stock: 3, installServiceId: 'ponytail', bg: 'linear-gradient(160deg,#D1BFA6,#9A8268)' },
  { id: '5x5-hd-closure', image: '/products/5x5-hd-closure.jpg', name: '5x5 Closure 14"', category: 'Closures and frontals', texture: 'Straight', priceKobo: nairaToKobo(65000), stock: 15, installServiceId: '5x5-closure-installation', bg: 'linear-gradient(160deg,#CDB89C,#7A634A)' },
  { id: 'full-hd-frontal-13x6-16', image: '/products/full-hd-frontal-13x6-16.jpg', name: 'Full HD Frontal 13x6 16"', category: 'Closures and frontals', priceKobo: nairaToKobo(95000), stock: 5, installServiceId: 'revamping-with-frontal', bg: 'linear-gradient(160deg,#B8A08A,#5E4A3A)' },
  { id: 'edge-brush-silk-scarf-set', image: '/products/edge-brush-silk-scarf-set.jpg', name: 'Edge Brush & Silk Scarf Set', category: 'Hair care accessories', priceKobo: nairaToKobo(8500), stock: 30, bg: 'linear-gradient(160deg,#E2D3BC,#9B8068)' },
];

export const SERVICES: Service[] = [
  { id: 'bone-straight-6-14', name: 'Bone straight 6–14 inches', description: 'Sleek straight, 6 to 14 inches', priceKobo: nairaToKobo(7000) },
  { id: 'bone-straight-16-30', name: 'Bone straight 16–30 inches', description: 'Sleek straight, 16 to 30 inches', priceKobo: nairaToKobo(10000) },
  { id: 'pixel-deep-wave-6-16', name: 'Pixel curls / deep wave 6–16 inches', description: 'Pixel curls or deep wave, 6 to 16 inches', priceKobo: nairaToKobo(7000) },
  { id: 'pixel-deep-wave-18-30', name: 'Pixel curls / deep wave 18–30 inches', description: 'Pixel curls or deep wave, 18 to 30 inches', priceKobo: nairaToKobo(10000) },
  { id: 'revamping-with-frontal', name: 'Revamping of hairs with frontal', description: 'Revamping of hair with a frontal', priceKobo: nairaToKobo(12000) },
  { id: 'wigging', name: 'Wigging', description: 'Wig service', priceKobo: nairaToKobo(6000) },
  { id: 'hair-washing', name: 'Hair washing', description: 'Wash, condition and blow-dry', priceKobo: nairaToKobo(2000) },
  { id: 'cornrows', name: 'Cornrows', description: 'Neat, flat cornrows', priceKobo: nairaToKobo(2000) },
  { id: 'ponytail', name: 'Ponytail', description: 'Styled ponytail', priceKobo: nairaToKobo(8000) },
  { id: '5x5-closure-installation', name: '5x5 closure installation', description: 'Install and style your closure', priceKobo: nairaToKobo(15000) },
  { id: 'full-frontal-installation', name: 'Full frontal installation', description: 'Full frontal install and style', priceKobo: nairaToKobo(25000) },
];

export const DELIVERY = {
  pickup: { label: 'Pickup', feeKobo: 0 },
  standard: { label: 'Standard delivery', feeKobo: nairaToKobo(3000) },
  express: { label: 'Express delivery', feeKobo: nairaToKobo(6000) },
} as const;
export type DeliveryKey = keyof typeof DELIVERY;

export const DISCOUNT_CODES: Record<string, number> = { SLH10: 10 }; // demo only, percent off

export const NIGERIAN_STATES = ['Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT (Abuja)', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara'];

// Business contact details come from Vite env vars, never hard-coded secrets.
export const BUSINESS = {
  whatsapp: import.meta.env.VITE_WHATSAPP_NUMBER ?? '2348107320860',
  bankName: import.meta.env.VITE_BANK_NAME ?? 'UBA',
  accountName: import.meta.env.VITE_BANK_ACCOUNT_NAME ?? 'Aigbogie Elizabeth',
  accountNumber: import.meta.env.VITE_BANK_ACCOUNT_NUMBER ?? '2121265393',
  instagram: 'https://instagram.com/successluxury_hairs1',
  tiktok: 'https://www.tiktok.com/',
};

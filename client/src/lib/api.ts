import type { Product, Service } from './data';
import { PRODUCTS, SERVICES } from './data';

// Where the backend API lives. Set VITE_API_URL in client/.env to change it.
const API = import.meta.env.VITE_API_URL ?? 'http://localhost:4000';
export const API_BASE = API;

type ApiProduct = {
  id: string;
  slug: string;
  name: string;
  category: string;
  texture: string | null;
  lengthInches: number | null;
  priceKobo: number;
  compareAtKobo: number | null;
  stock: number;
};

// Turns an API product into the shape the pages use. Photos and bundle links are matched by product id.
function toProduct(p: ApiProduct): Product {
  const sample = PRODUCTS.find((s) => s.id === p.slug);
  return {
    id: p.slug,
    name: p.name,
    category: p.category,
    texture: p.texture ?? undefined,
    priceKobo: p.priceKobo,
    compareAtKobo: p.compareAtKobo ?? undefined,
    stock: p.stock,
    installServiceId: sample?.installServiceId,
    image: `/products/${p.slug}.jpg`,
    bg: sample?.bg ?? 'linear-gradient(160deg,#D6C3A6,#8A7158)',
  };
}

// Loads all active products from the database.
export async function fetchProducts(): Promise<Product[]> {
  const res = await fetch(`${API}/api/products`);
  if (!res.ok) throw new Error('Could not load products');
  const body = (await res.json()) as { data: ApiProduct[] };
  return body.data.map(toProduct);
}

// Loads one product by its id (slug). Throws if it isn't found.
export async function fetchProduct(slug: string): Promise<Product> {
  const res = await fetch(`${API}/api/products/${encodeURIComponent(slug)}`);
  if (!res.ok) throw new Error('Product not found');
  const body = (await res.json()) as { data: ApiProduct };
  return toProduct(body.data);
}

export type PublicReview = { id: string; authorName: string; rating: number; body: string; createdAt: string };

// Approved reviews for a product, with the average rating.
export async function fetchReviews(slug: string): Promise<{ average: number | null; count: number; reviews: PublicReview[] }> {
  const res = await fetch(`${API}/api/products/${encodeURIComponent(slug)}/reviews`);
  if (!res.ok) throw new Error('Could not load reviews');
  const body = (await res.json()) as { data: { average: number | null; count: number; reviews: PublicReview[] } };
  return body.data;
}

// Sends a review from a customer who received the order. It appears after approval.
export async function submitReview(input: { orderNumber: string; email: string; productSlug: string; rating: number; authorName: string; body: string }): Promise<string> {
  const res = await fetch(`${API}/api/reviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? 'Could not send your review');
  return body.data.message as string;
}

// Active booking services and their prices, from the database.
export async function fetchServices(): Promise<Service[]> {
  const res = await fetch(`${API}/api/services`);
  if (!res.ok) throw new Error('Could not load services');
  const body = (await res.json()) as { data: Service[] };
  return body.data;
}

// Checks a discount code with the server. Throws if it is not valid.
export async function fetchDiscount(code: string): Promise<{ code: string; percentOff: number }> {
  const res = await fetch(`${API}/api/discounts/${encodeURIComponent(code)}`);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? 'That code is not valid');
  return body.data as { code: string; percentOff: number };
}

// Loaded once per visit and shared by all cards and pages. Falls back to the built-in lists.
// Kept for one minute, so admin changes show up quickly without a page reload.
const CACHE_MS = 60 * 1000;
let cachedServices: { at: number; value: Promise<Service[]> } | null = null;
export function loadServices(): Promise<Service[]> {
  if (!cachedServices || Date.now() - cachedServices.at > CACHE_MS) {
    cachedServices = { at: Date.now(), value: fetchServices().catch(() => SERVICES) };
  }
  return cachedServices.value;
}
let cachedProducts: { at: number; value: Promise<Product[]> } | null = null;
export function loadProducts(): Promise<Product[]> {
  if (!cachedProducts || Date.now() - cachedProducts.at > CACHE_MS) {
    cachedProducts = { at: Date.now(), value: fetchProducts().catch(() => PRODUCTS) };
  }
  return cachedProducts.value;
}

export type TrackedOrder = {
  orderNumber: string;
  status: string;
  createdAt: string;
  totalKobo: number;
  deliveryMethod: string;
  deliveryCity: string;
  deliveryState: string;
  items: { name: string; quantity: number }[];
};

// Looks up an order with its number and the email used to order.
export async function trackOrder(orderNumber: string, email: string): Promise<TrackedOrder> {
  const res = await fetch(`${API}/api/orders/track`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderNumber, email }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? 'Could not find that order.');
  return body.data as TrackedOrder;
}

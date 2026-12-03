import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { PRODUCTS, SERVICES, CATEGORIES, type Product, type Service } from './data';

// DEMO ONLY: products, services, discounts and reviews still live in this browser.
// Orders and bookings come from the database.
export type AdminProduct = Product & { archived: boolean; featured: boolean; bestSeller: boolean; texture?: string; lengthInches?: number };
export type OrderStatus = 'Awaiting transfer' | 'Transfer confirmed' | 'Packed' | 'Out for delivery' | 'Delivered' | 'Cancelled';
export type AdminOrder = { id: string; customer: string; phone: string; date: string; totalKobo: number; status: OrderStatus };
export type BookingStatus = 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled';
export type AdminBooking = { id: string; customer: string; phone: string; service: string; date: string; time: string; status: BookingStatus };
export type Discount = { code: string; percentOff: number; active: boolean };
export type AdminReview = { id: string; product: string; author: string; rating: number; text: string; approved: boolean };

const KEY = 'slh-admin-data';

const SAMPLE_ORDERS: AdminOrder[] = [];
const SAMPLE_BOOKINGS: AdminBooking[] = [];
const SAMPLE_REVIEWS: AdminReview[] = [
  { id: 'RV-1', product: 'Body Wave 20" HD Lace Wig', author: 'Sample customer', rating: 5, text: 'Sample review waiting for approval.', approved: false },
];
const SAMPLE_DISCOUNTS: Discount[] = [{ code: 'SLH10', percentOff: 10, active: true }];

type Data = { products: AdminProduct[]; services: Service[]; orders: AdminOrder[]; bookings: AdminBooking[]; discounts: Discount[]; reviews: AdminReview[] };

function initial(): Data {
  return {
    products: PRODUCTS.map((p) => ({ ...p, archived: false, featured: false, bestSeller: false, lengthInches: undefined })),
    services: SERVICES,
    orders: SAMPLE_ORDERS,
    bookings: SAMPLE_BOOKINGS,
    discounts: SAMPLE_DISCOUNTS,
    reviews: SAMPLE_REVIEWS,
  };
}

function load(): Data {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Data) : initial();
  } catch {
    return initial();
  }
}

type AdminCtx = Data & {
  saveProduct: (p: AdminProduct) => void;
  archiveProduct: (id: string, archived: boolean) => void;
  deleteProduct: (id: string) => void;
  setOrderStatus: (id: string, s: OrderStatus) => void;
  setBookingStatus: (id: string, s: BookingStatus) => void;
  setServicePrice: (id: string, priceKobo: number) => void;
  addDiscount: (d: Discount) => void;
  toggleDiscount: (code: string) => void;
  setReviewApproved: (id: string, approved: boolean) => void;
  resetDemo: () => void;
};

const Ctx = createContext<AdminCtx | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data>(load);
  useEffect(() => { try { window.localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* ignore */ } }, [data]);

  const value = useMemo<AdminCtx>(() => ({
    ...data,
    saveProduct: (p) => setData((d) => ({
      ...d,
      products: d.products.some((x) => x.id === p.id) ? d.products.map((x) => (x.id === p.id ? p : x)) : [...d.products, p],
    })),
    archiveProduct: (id, archived) => setData((d) => ({ ...d, products: d.products.map((p) => (p.id === id ? { ...p, archived } : p)) })),
    deleteProduct: (id) => setData((d) => ({ ...d, products: d.products.filter((p) => p.id !== id) })),
    setOrderStatus: (id, s) => setData((d) => ({ ...d, orders: d.orders.map((o) => (o.id === id ? { ...o, status: s } : o)) })),
    setBookingStatus: (id, s) => setData((d) => ({ ...d, bookings: d.bookings.map((b) => (b.id === id ? { ...b, status: s } : b)) })),
    setServicePrice: (id, priceKobo) => setData((d) => ({ ...d, services: d.services.map((s) => (s.id === id ? { ...s, priceKobo } : s)) })),
    addDiscount: (dc) => setData((d) => ({ ...d, discounts: [...d.discounts.filter((x) => x.code !== dc.code), dc] })),
    toggleDiscount: (code) => setData((d) => ({ ...d, discounts: d.discounts.map((x) => (x.code === code ? { ...x, active: !x.active } : x)) })),
    setReviewApproved: (id, approved) => setData((d) => ({ ...d, reviews: d.reviews.map((r) => (r.id === id ? { ...r, approved } : r)) })),
    resetDemo: () => setData(initial()),
  }), [data]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAdmin() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAdmin must be used inside AdminProvider');
  return v;
}

export { CATEGORIES };

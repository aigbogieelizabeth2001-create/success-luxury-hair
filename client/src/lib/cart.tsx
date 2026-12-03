import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { PRODUCTS, DELIVERY, type DeliveryKey, type Product } from './data';
import { fetchDiscount } from './api';

// The bag is kept per browser. The server does not price anything from the client yet.
export type CartLine = { productId: string; qty: number };


const KEY = 'slh-cart';

function loadLines(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as CartLine[]) : [];
  } catch {
    return []; // private mode or blocked storage: start empty
  }
}

type CartContext = {
  lines: CartLine[];
  count: number;
  add: (product: Product) => void;
  setQty: (productId: string, qty: number) => void;
  clear: () => void;
  subtotalKobo: number;
  discountKobo: number;
  deliveryKobo: number;
  totalKobo: number;
  promoCode: string | null;
  applyPromo: (code: string) => Promise<string>;
  removePromo: () => void;
  delivery: DeliveryKey;
  setDelivery: (d: DeliveryKey) => void;
  productFor: (id: string) => Product | undefined;
};

const Ctx = createContext<CartContext | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(loadLines);
  const [promo, setPromo] = useState<{ code: string; percent: number } | null>(null);
  const promoCode = promo?.code ?? null;
  const [delivery, setDelivery] = useState<DeliveryKey>('standard');

  useEffect(() => {
    try { window.localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* ignore */ }
  }, [lines]);

  const value = useMemo<CartContext>(() => {
    const productFor = (id: string) => PRODUCTS.find((p) => p.id === id);
    const subtotalKobo = lines.reduce((sum, l) => sum + (productFor(l.productId)?.priceKobo ?? 0) * l.qty, 0);
    const percent = promo?.percent ?? 0;
    const discountKobo = Math.round((subtotalKobo * percent) / 100);
    const deliveryKobo = lines.length ? DELIVERY[delivery].feeKobo : 0;
    return {
      lines,
      count: lines.reduce((n, l) => n + l.qty, 0),
      add: (product) => setLines((prev) => {
        const found = prev.find((l) => l.productId === product.id);
        return found
          ? prev.map((l) => (l.productId === product.id ? { ...l, qty: l.qty + 1 } : l))
          : [...prev, { productId: product.id, qty: 1 }];
      }),
      setQty: (productId, qty) => setLines((prev) =>
        qty <= 0 ? prev.filter((l) => l.productId !== productId)
          : prev.map((l) => (l.productId === productId ? { ...l, qty } : l))),
      clear: () => { setLines([]); setPromo(null); },
      subtotalKobo,
      discountKobo,
      deliveryKobo,
      totalKobo: subtotalKobo - discountKobo + deliveryKobo,
      promoCode,
      applyPromo: async (code) => {
        const c = code.trim().toUpperCase();
        if (!c) return 'Enter a code.';
        try {
          const d = await fetchDiscount(c);
          setPromo({ code: d.code, percent: d.percentOff });
          return `Code ${d.code} applied.`;
        } catch (err) {
          setPromo(null);
          return err instanceof Error ? err.message : 'That code is not valid.';
        }
      },
      removePromo: () => setPromo(null),
      delivery,
      setDelivery,
      productFor,
    };
  }, [lines, promo, delivery]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useCart must be used inside CartProvider');
  return v;
}

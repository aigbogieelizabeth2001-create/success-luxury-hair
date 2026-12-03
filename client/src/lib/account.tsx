import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

// DEMO ONLY: accounts are stored in this browser. No password checking or security yet.
// Replace with the backend auth API (hashed passwords, sessions) before launch.
export type Address = { id: string; label: string; line1: string; city: string; state: string };
export type Profile = { name: string; email: string; phone: string };
export type SampleOrder = { id: string; date: string; total: number; status: string };

const KEY = 'slh-account';
type Stored = { profile: Profile | null; addresses: Address[]; wishlist: string[] };
const EMPTY: Stored = { profile: null, addresses: [], wishlist: [] };

function load(): Stored {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as Stored) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

// Sample order history, shown until orders are connected to the backend.
export const SAMPLE_ORDERS: SampleOrder[] = [
  { id: 'SLH-1024', date: '2026-11-20', total: 53000000, status: 'Delivered' },
  { id: 'SLH-1031', date: '2026-11-28', total: 29000000, status: 'Out for delivery' },
];

type AccountCtx = Stored & {
  signedIn: boolean;
  signIn: (email: string, name?: string) => void;
  signOut: () => void;
  updateProfile: (p: Profile) => void;
  addAddress: (a: Omit<Address, 'id'>) => void;
  removeAddress: (id: string) => void;
  toggleWishlist: (productId: string) => void;
};

const Ctx = createContext<AccountCtx | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Stored>(load);

  useEffect(() => {
    try { window.localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* ignore */ }
  }, [data]);

  const value = useMemo<AccountCtx>(() => ({
    ...data,
    signedIn: data.profile !== null,
    signIn: (email, name) => setData((d) => ({ ...d, profile: { name: name?.trim() || email.split('@')[0], email, phone: d.profile?.phone ?? '' } })),
    signOut: () => setData((d) => ({ ...d, profile: null })),
    updateProfile: (p) => setData((d) => ({ ...d, profile: p })),
    addAddress: (a) => setData((d) => ({ ...d, addresses: [...d.addresses, { ...a, id: String(Date.now()) }] })),
    removeAddress: (id) => setData((d) => ({ ...d, addresses: d.addresses.filter((x) => x.id !== id) })),
    toggleWishlist: (productId) => setData((d) => ({
      ...d,
      wishlist: d.wishlist.includes(productId) ? d.wishlist.filter((x) => x !== productId) : [...d.wishlist, productId],
    })),
  }), [data]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAccount() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAccount must be used inside AccountProvider');
  return v;
}

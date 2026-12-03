import { useEffect, useState, type FormEvent } from 'react';
import { API_BASE } from '../lib/api';
import { useAdmin, CATEGORIES } from '../lib/admin';
import { formatNaira, nairaToKobo } from '../lib/format';

// The admin password is checked by the backend. It is kept in this browser tab only.
const SESSION = 'slh-admin-token';

// Calls the admin API with the session saved at sign-in. If the session has expired, asks for sign-in again.
function adminFetch(path: string, init?: RequestInit) {
  const token = sessionStorage.getItem(SESSION) ?? '';
  return fetch(`${API_BASE}/api/admin${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  }).then((res) => {
    if (res.status === 401) {
      try { sessionStorage.removeItem(SESSION); } catch { /* ignore */ }
      window.location.reload();
    }
    return res;
  });
}

const ORDER_LABEL: Record<string, string> = {
  PENDING_PAYMENT: 'Awaiting transfer', PAYMENT_CONFIRMED: 'Transfer confirmed', PACKED: 'Packed',
  OUT_FOR_DELIVERY: 'Out for delivery', DELIVERED: 'Delivered', CANCELLED: 'Cancelled',
};
const BOOKING_LABEL: Record<string, string> = { PENDING: 'Pending', CONFIRMED: 'Confirmed', COMPLETED: 'Completed', CANCELLED: 'Cancelled' };

type ApiOrder = { orderNumber: string; customerName: string; customerPhone: string; totalKobo: number; status: string; createdAt: string; deliveryState: string; deliveryCity: string; deliveryAddress: string; items: { name: string; quantity: number }[] };
type ApiBooking = { bookingNumber: string; customerName: string; customerPhone: string; service: string; startsAt: string; priceKobo: number; notes: string | null; status: string; createdAt: string };
type ApiAdminProduct = { slug: string; name: string; description: string; category: string; texture: string | null; lengthInches: number | null; priceKobo: number; compareAtKobo: number | null; stock: number; status: string; isFeatured: boolean; isBestSeller: boolean };
type ApiAdminService = { slug: string; name: string; description: string; priceKobo: number; active: boolean };
type ApiDiscount = { code: string; percentOff: number; active: boolean; usedCount: number; usageLimit: number | null; expiresAt: string | null };
type ApiReview = { id: string; product: string; authorName: string; customerEmail: string | null; orderNumber: string | null; rating: number; body: string; approved: boolean; createdAt: string };
// Builds a WhatsApp link with a message ready to review and send. The admin taps send.
function waLink(phone: string, text: string): string {
  let digits = phone.replace(/[^0-9]/g, '');
  if (digits.startsWith('0')) digits = '234' + digits.slice(1);
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
function orderMessage(o: ApiOrder): string {
  return `Hello ${o.customerName}, this is Success Luxury Hair. Your order ${o.orderNumber} is now: ${ORDER_LABEL[o.status] ?? o.status}. Thank you for shopping with us.`;
}
function bookingMessage(b: ApiBooking): string {
  const when = new Date(b.startsAt).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short', hour12: true });
  return `Hello ${b.customerName}, this is Success Luxury Hair. Your ${b.service} booking ${b.bookingNumber} on ${when} is now: ${BOOKING_LABEL[b.status] ?? b.status}.`;
}

type Section = 'dashboard' | 'products' | 'orders' | 'bookings' | 'services' | 'discounts' | 'reviews';

function Gate({ onOk }: { onOk: () => void }) {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr('');
    try {
      const res = await fetch(`${API_BASE}/api/auth/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password: pw }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) { setErr(body.error ?? 'Could not sign in.'); return; }
      try { sessionStorage.setItem(SESSION, body.data.token); } catch { /* ignore */ }
      onOk();
    } catch {
      setErr('Could not reach the server. Is the backend running?');
    }
  };
  return (
    <section className="mx-auto max-w-md px-4 py-16">
      <form onSubmit={submit} className="panel grid gap-4">
        <h1 className="text-4xl text-accent">Admin sign-in</h1>
        <p className="text-sm text-muted">Sign in with your admin email and password.</p>
        <div><label className="label" htmlFor="adm_email">Email</label><input id="adm_email" type="email" autoComplete="username" className="field" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label className="label" htmlFor="adm_pw">Password</label><input id="adm_pw" type="password" autoComplete="current-password" className="field" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
        {err && <p className="text-sm text-[#A4402F]" role="alert">{err}</p>}
        <button className="btn" type="submit">Sign in</button>
      </form>
    </section>
  );
}

function Dashboard() {
  const a = useAdmin();
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [bookings, setBookings] = useState<ApiBooking[]>([]);
  const [reviews, setReviews] = useState<ApiReview[]>([]);
  const [liveProducts, setLiveProducts] = useState<ApiAdminProduct[]>([]);
  useEffect(() => {
    adminFetch('/products').then((r) => r.json()).then((b) => setLiveProducts(b.data ?? [])).catch(() => {});
    adminFetch('/reviews').then((r) => r.json()).then((b) => setReviews(b.data ?? [])).catch(() => {});
    adminFetch('/orders').then((r) => r.json()).then((b) => setOrders(b.data ?? [])).catch(() => {});
    adminFetch('/bookings').then((r) => r.json()).then((b) => setBookings(b.data ?? [])).catch(() => {});
  }, []);
  const paid = orders.filter((o) => o.status !== 'PENDING_PAYMENT' && o.status !== 'CANCELLED');
  const revenue = paid.reduce((s, o) => s + o.totalKobo, 0);
  const low = liveProducts.filter((p) => p.status === 'ACTIVE' && p.stock <= 4);
  const cards = [
    ['Sales (confirmed orders)', formatNaira(revenue)],
    ['Orders awaiting action', String(orders.filter((o) => o.status === 'PENDING_PAYMENT' || o.status === 'PAYMENT_CONFIRMED').length)],
    ['Pending bookings', String(bookings.filter((b) => b.status === 'PENDING').length)],
    ['Reviews to approve', String(reviews.filter((r) => !r.approved).length)],
  ];
  return (
    <div className="grid gap-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(([t, v]) => (
          <div key={t} className="panel"><p className="text-sm text-muted">{t}</p><p className="mt-2 font-script text-4xl text-accent">{v}</p></div>
        ))}
      </div>
      <div className="panel">
        <h2 className="text-3xl text-accent">Low stock (4 or fewer)</h2>
        {low.length === 0 ? <p className="mt-2 text-muted">Nothing low right now.</p> : (
          <ul className="mt-3 divide-y divide-line">
            {low.map((p) => <li key={p.slug} className="flex justify-between py-2"><span>{p.name}</span><span className="font-semibold">{p.stock} left</span></li>)}
          </ul>
        )}
      </div>
      <button className="btn-outline w-fit" onClick={a.resetDemo}>Reset demo data (services and discounts)</button>
    </div>
  );
}

function ProductForm({ initial, onDone }: { initial: ApiAdminProduct | null; onDone: () => void }) {
  const [f, setF] = useState({
    name: initial?.name ?? '',
    category: initial?.category ?? CATEGORIES[0],
    texture: initial?.texture ?? '',
    length: String(initial?.lengthInches ?? ''),
    price: initial ? String(initial.priceKobo / 100) : '',
    compare: initial?.compareAtKobo ? String(initial.compareAtKobo / 100) : '',
    stock: String(initial?.stock ?? 0),
    description: initial?.description ?? '',
    featured: initial?.isFeatured ?? false,
    bestSeller: initial?.isBestSeller ?? false,
  });
  const [err, setErr] = useState('');
  const set = (k: keyof typeof f, v: string | boolean) => setF({ ...f, [k]: v });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const price = Number(f.price);
    if (!f.name.trim()) { setErr('Enter a product name.'); return; }
    if (!(price > 0)) { setErr('Enter a price in naira.'); return; }
    if (!(Number(f.stock) >= 0)) { setErr('Stock must be 0 or more.'); return; }
    const body = {
      name: f.name.trim(),
      category: f.category,
      texture: f.texture.trim() || null,
      lengthInches: f.length ? Number(f.length) : null,
      priceKobo: nairaToKobo(price),
      compareAtKobo: f.compare && Number(f.compare) > price ? nairaToKobo(Number(f.compare)) : null,
      stock: Number(f.stock),
      description: f.description.trim() || null,
      isFeatured: f.featured,
      isBestSeller: f.bestSeller,
    };
    try {
      const res = initial
        ? await adminFetch(`/products/${initial.slug}`, { method: 'PATCH', body: JSON.stringify(body) })
        : await adminFetch('/products', { method: 'POST', body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setErr(data.error ?? 'Could not save the product.'); return; }
      onDone();
    } catch {
      setErr('Could not reach the server.');
    }
  };

  return (
    <form onSubmit={submit} noValidate className="panel grid gap-4 sm:grid-cols-2">
      <h3 className="text-3xl text-accent sm:col-span-2">{initial ? 'Edit product' : 'Add product'}</h3>
      <div className="sm:col-span-2"><label className="label" htmlFor="p_name">Name</label><input id="p_name" className="field" value={f.name} onChange={(e) => set('name', e.target.value)} /></div>
      <div><label className="label" htmlFor="p_cat">Category</label><select id="p_cat" className="field" value={f.category} onChange={(e) => set('category', e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
      <div><label className="label" htmlFor="p_tex">Texture</label><input id="p_tex" className="field" value={f.texture} onChange={(e) => set('texture', e.target.value)} /></div>
      <div><label className="label" htmlFor="p_len">Length (inches)</label><input id="p_len" type="number" className="field" value={f.length} onChange={(e) => set('length', e.target.value)} /></div>
      <div><label className="label" htmlFor="p_stock">Stock</label><input id="p_stock" type="number" className="field" value={f.stock} onChange={(e) => set('stock', e.target.value)} /></div>
      <div><label className="label" htmlFor="p_price">Price (₦)</label><input id="p_price" type="number" className="field" value={f.price} onChange={(e) => set('price', e.target.value)} /></div>
      <div><label className="label" htmlFor="p_cmp">Old price (₦, optional)</label><input id="p_cmp" type="number" className="field" value={f.compare} onChange={(e) => set('compare', e.target.value)} /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="p_desc">Description</label><textarea id="p_desc" rows={3} className="field" value={f.description} onChange={(e) => set('description', e.target.value)} /></div>
      <label className="flex items-center gap-2"><input type="checkbox" className="accent-[#8B6A33]" checked={f.featured} onChange={(e) => set('featured', e.target.checked)} /> Featured</label>
      <label className="flex items-center gap-2"><input type="checkbox" className="accent-[#8B6A33]" checked={f.bestSeller} onChange={(e) => set('bestSeller', e.target.checked)} /> Best seller</label>
      {err && <p className="text-sm text-[#A4402F] sm:col-span-2" role="alert">{err}</p>}
      <div className="flex gap-3 sm:col-span-2"><button className="btn" type="submit">Save product</button><button type="button" className="btn-outline" onClick={onDone}>Cancel</button></div>
    </form>
  );
}

function Products() {
  const [products, setProducts] = useState<ApiAdminProduct[]>([]);
  const [editing, setEditing] = useState<ApiAdminProduct | 'new' | null>(null);
  const [error, setError] = useState('');
  const load = () => {
    adminFetch('/products')
      .then((r) => r.json().then((b) => ({ ok: r.ok, b })))
      .then(({ ok, b }) => { if (ok) { setProducts(b.data); setError(''); } else setError(b.error ?? 'Could not load products.'); })
      .catch(() => setError('Could not reach the server.'));
  };
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, []);
  const setStatus = (p: ApiAdminProduct, status: string) => {
    adminFetch(`/products/${p.slug}`, { method: 'PATCH', body: JSON.stringify({ status }) })
      .then((r) => { if (!r.ok) setError('Could not update that product.'); load(); })
      .catch(() => setError('Could not reach the server.'));
  };
  const remove = (p: ApiAdminProduct) => {
    if (!window.confirm(`Delete ${p.name}? This cannot be undone.`)) return;
    adminFetch(`/products/${p.slug}`, { method: 'DELETE' })
      .then((r) => r.json().then((b) => ({ ok: r.ok, b })))
      .then(({ ok, b }) => { if (!ok) setError(b.error ?? 'Could not delete that product.'); load(); })
      .catch(() => setError('Could not reach the server.'));
  };
  if (editing) return <ProductForm initial={editing === 'new' ? null : editing} onDone={() => { setEditing(null); load(); }} />;
  return (
    <div className="grid gap-4">
      <div className="flex justify-between"><h2 className="text-4xl text-accent">Products</h2><button className="btn" onClick={() => setEditing('new')}>Add product</button></div>
      <p className="text-sm text-muted">Live from the database. Archived products are hidden from the shop. Products that have been ordered can be archived but not deleted.</p>
      {error && <p className="text-sm text-[#A4402F]" role="alert">{error}</p>}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line text-muted"><tr><th className="py-2">Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th /></tr></thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.slug} className="border-b border-line">
                <td className="py-2 pr-3">{p.name}</td><td>{p.category}</td><td className="tabular-nums">{formatNaira(p.priceKobo)}</td><td>{p.stock}</td>
                <td>{p.status === 'ARCHIVED' ? 'Archived' : 'Live'}</td>
                <td className="whitespace-nowrap text-right">
                  <button className="mr-3 text-accent underline" onClick={() => setEditing(p)}>Edit</button>
                  <button className="mr-3 text-accent underline" onClick={() => setStatus(p, p.status === 'ARCHIVED' ? 'ACTIVE' : 'ARCHIVED')}>{p.status === 'ARCHIVED' ? 'Restore' : 'Archive'}</button>
                  <button className="text-[#A4402F] underline" onClick={() => remove(p)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Orders() {
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [error, setError] = useState('');
  const load = () => {
    adminFetch('/orders')
      .then((r) => r.json().then((b) => ({ ok: r.ok, b })))
      .then(({ ok, b }) => { if (ok) { setOrders(b.data); setError(''); } else setError(b.error ?? 'Could not load orders.'); })
      .catch(() => setError('Could not reach the server.'));
  };
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, []);
  const change = (orderNumber: string, status: string) => {
    adminFetch(`/orders/${orderNumber}`, { method: 'PATCH', body: JSON.stringify({ status }) })
      .then((r) => { if (!r.ok) setError('Could not update that order.'); load(); })
      .catch(() => setError('Could not reach the server.'));
  };
  return (
    <div className="grid gap-4">
      <h2 className="text-4xl text-accent">Orders</h2>
      <p className="text-sm text-muted">Real orders from the database, newest first. Confirm a transfer by choosing "Transfer confirmed".</p>
      {error && <p className="text-sm text-[#A4402F]" role="alert">{error}</p>}
      {orders.length === 0 && !error && <p className="text-muted">No orders yet.</p>}
      {orders.map((o) => (
        <div key={o.orderNumber} className="panel grid gap-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><p className="font-medium">{o.orderNumber}</p><p className="text-sm text-muted">{o.customerName} · {o.customerPhone} · Placed {new Date(o.createdAt).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short', hour12: true })}</p></div>
            <p className="tabular-nums">{formatNaira(o.totalKobo)}</p>
            <label className="sr-only" htmlFor={`os_${o.orderNumber}`}>Status for {o.orderNumber}</label>
            <select id={`os_${o.orderNumber}`} className="field w-auto" value={o.status} onChange={(e) => change(o.orderNumber, e.target.value)}>
              {Object.entries(ORDER_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <a href={waLink(o.customerPhone, orderMessage(o))} target="_blank" rel="noopener noreferrer" className="text-sm text-accent underline">WhatsApp customer</a>
          </div>
          <p className="text-sm">{o.items.map((i) => `${i.quantity} x ${i.name}`).join('; ')}</p>
          <p className="text-sm text-muted">Deliver to: {o.deliveryAddress}, {o.deliveryCity}, {o.deliveryState}</p>
        </div>
      ))}
    </div>
  );
}

function Bookings() {
  const [bookings, setBookings] = useState<ApiBooking[]>([]);
  const [error, setError] = useState('');
  const load = () => {
    adminFetch('/bookings')
      .then((r) => r.json().then((b) => ({ ok: r.ok, b })))
      .then(({ ok, b }) => { if (ok) { setBookings(b.data); setError(''); } else setError(b.error ?? 'Could not load bookings.'); })
      .catch(() => setError('Could not reach the server.'));
  };
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, []);
  const change = (bookingNumber: string, status: string) => {
    adminFetch(`/bookings/${bookingNumber}`, { method: 'PATCH', body: JSON.stringify({ status }) })
      .then((r) => { if (!r.ok) setError('Could not update that booking.'); load(); })
      .catch(() => setError('Could not reach the server.'));
  };
  return (
    <div className="grid gap-4">
      <h2 className="text-4xl text-accent">Bookings</h2>
      <p className="text-sm text-muted">Real bookings from the database, soonest first.</p>
      {error && <p className="text-sm text-[#A4402F]" role="alert">{error}</p>}
      {bookings.length === 0 && !error && <p className="text-muted">No bookings yet.</p>}
      {bookings.map((b) => (
        <div key={b.bookingNumber} className="panel flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-medium">{b.service} · {b.bookingNumber}</p>
            <p className="text-sm text-muted">{b.customerName} · {b.customerPhone}</p>
            <p className="text-sm">Booked on {new Date(b.createdAt).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short', hour12: true })}</p>
            <p className="text-sm">Appointment: {new Date(b.startsAt).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short', hour12: true })}</p>
            {b.notes && <p className="text-sm">Note: {b.notes}</p>}
          </div>
          <label className="sr-only" htmlFor={`bs_${b.bookingNumber}`}>Status for {b.bookingNumber}</label>
          <select id={`bs_${b.bookingNumber}`} className="field w-auto" value={b.status} onChange={(e) => change(b.bookingNumber, e.target.value)}>
            {Object.entries(BOOKING_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <a href={waLink(b.customerPhone, bookingMessage(b))} target="_blank" rel="noopener noreferrer" className="text-sm text-accent underline">WhatsApp customer</a>
        </div>
      ))}
    </div>
  );
}

function Services() {
  const [services, setServices] = useState<ApiAdminService[]>([]);
  const [error, setError] = useState('');
  const load = () => {
    adminFetch('/services')
      .then((r) => r.json().then((b) => ({ ok: r.ok, b })))
      .then(({ ok, b }) => { if (ok) { setServices(b.data); setError(''); } else setError(b.error ?? 'Could not load services.'); })
      .catch(() => setError('Could not reach the server.'));
  };
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, []);
  const savePrice = (slug: string, naira: number) => {
    adminFetch(`/services/${slug}`, { method: 'PATCH', body: JSON.stringify({ priceKobo: Math.round(naira * 100) }) })
      .then((r) => { if (!r.ok) setError('Could not save that price.'); load(); })
      .catch(() => setError('Could not reach the server.'));
  };
  return (
    <div className="grid gap-4">
      <h2 className="text-4xl text-accent">Services and prices</h2>
      <p className="text-sm text-muted">Live from the database. A new price applies to new bookings. Type a new price and leave the box to save it.</p>
      {error && <p className="text-sm text-[#A4402F]" role="alert">{error}</p>}
      {services.map((s) => (
        <div key={s.slug} className="panel flex flex-wrap items-center justify-between gap-3">
          <p className="font-medium">{s.name}</p>
          <label className="sr-only" htmlFor={`sp_${s.slug}`}>Price for {s.name} in naira</label>
          <div className="flex items-center gap-2"><span>₦</span>
            <input id={`sp_${s.slug}`} type="number" className="field w-32" defaultValue={s.priceKobo / 100}
              onBlur={(e) => { const v = Number(e.target.value); if (v > 0 && v * 100 !== s.priceKobo) savePrice(s.slug, v); }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Discounts() {
  const [codes, setCodes] = useState<ApiDiscount[]>([]);
  const [code, setCode] = useState('');
  const [pct, setPct] = useState('10');
  const [error, setError] = useState('');
  const load = () => {
    adminFetch('/discounts')
      .then((r) => r.json().then((b) => ({ ok: r.ok, b })))
      .then(({ ok, b }) => { if (ok) { setCodes(b.data); setError(''); } else setError(b.error ?? 'Could not load codes.'); })
      .catch(() => setError('Could not reach the server.'));
  };
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, []);
  const toggle = (c: ApiDiscount) => {
    adminFetch(`/discounts/${c.code}`, { method: 'PATCH', body: JSON.stringify({ active: !c.active }) })
      .then((r) => { if (!r.ok) setError('Could not update that code.'); load(); })
      .catch(() => setError('Could not reach the server.'));
  };
  const add = (e: FormEvent) => {
    e.preventDefault();
    adminFetch('/discounts', { method: 'POST', body: JSON.stringify({ code: code.trim(), percentOff: Number(pct) }) })
      .then((r) => r.json().then((b) => ({ ok: r.ok, b })))
      .then(({ ok, b }) => { if (!ok) { setError(b.error ?? 'Could not add that code.'); return; } setCode(''); setError(''); load(); })
      .catch(() => setError('Could not reach the server.'));
  };
  return (
    <div className="grid gap-6">
      <h2 className="text-4xl text-accent">Discount codes</h2>
      <p className="text-sm text-muted">Live from the database. The checkout only accepts codes that are on and not expired.</p>
      {error && <p className="text-sm text-[#A4402F]" role="alert">{error}</p>}
      {codes.map((c) => (
        <div key={c.code} className="panel flex flex-wrap items-center justify-between gap-3">
          <p><span className="font-semibold">{c.code}</span> · {c.percentOff}% off · used {c.usedCount} {c.usedCount === 1 ? 'time' : 'times'} · {c.active ? 'On' : 'Off'}</p>
          <button className="text-accent underline" onClick={() => toggle(c)}>{c.active ? 'Turn off' : 'Turn on'}</button>
        </div>
      ))}
      <form onSubmit={add} className="panel grid gap-4 sm:grid-cols-3">
        <div><label className="label" htmlFor="dc_code">Code (letters and numbers)</label><input id="dc_code" className="field" value={code} onChange={(e) => setCode(e.target.value)} /></div>
        <div><label className="label" htmlFor="dc_pct">Percent off</label><input id="dc_pct" type="number" className="field" value={pct} onChange={(e) => setPct(e.target.value)} /></div>
        <button className="btn self-end" type="submit">Add code</button>
      </form>
    </div>
  );
}

function Reviews() {
  const [reviews, setReviews] = useState<ApiReview[]>([]);
  const [error, setError] = useState('');
  const load = () => {
    adminFetch('/reviews')
      .then((r) => r.json().then((b) => ({ ok: r.ok, b })))
      .then(({ ok, b }) => { if (ok) { setReviews(b.data); setError(''); } else setError(b.error ?? 'Could not load reviews.'); })
      .catch(() => setError('Could not reach the server.'));
  };
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, []);
  const setApproved = (id: string, approved: boolean) => {
    adminFetch(`/reviews/${id}`, { method: 'PATCH', body: JSON.stringify({ approved }) })
      .then((r) => { if (!r.ok) setError('Could not update that review.'); load(); })
      .catch(() => setError('Could not reach the server.'));
  };
  return (
    <div className="grid gap-4">
      <h2 className="text-4xl text-accent">Review moderation</h2>
      <p className="text-sm text-muted">Real reviews from customers. Only approved reviews appear on the product page.</p>
      {error && <p className="text-sm text-[#A4402F]" role="alert">{error}</p>}
      {reviews.length === 0 && !error && <p className="text-muted">No reviews yet.</p>}
      {reviews.map((r) => (
        <div key={r.id} className="panel grid gap-2">
          <p className="text-sm text-muted">{r.product} · {r.authorName} · {r.rating}/5 · {r.approved ? 'Approved' : 'Waiting for approval'}</p>
          <p className="text-sm text-muted">Order {r.orderNumber ?? '-'} · {r.customerEmail ?? '-'} · {new Date(r.createdAt).toLocaleDateString('en-NG')}</p>
          <p>{r.body}</p>
          <div><button className="text-accent underline" onClick={() => setApproved(r.id, !r.approved)}>{r.approved ? 'Hide' : 'Approve'}</button></div>
        </div>
      ))}
    </div>
  );
}

export function AdminPage() {
  const [ok, setOk] = useState(() => { try { return !!sessionStorage.getItem(SESSION); } catch { return false; } });
  const [section, setSection] = useState<Section>('dashboard');
  if (!ok) return <Gate onOk={() => setOk(true)} />;

  const items: [Section, string][] = [['dashboard', 'Dashboard'], ['products', 'Products'], ['orders', 'Orders'], ['bookings', 'Bookings'], ['services', 'Services'], ['discounts', 'Discounts'], ['reviews', 'Reviews']];
  const body = { dashboard: <Dashboard />, products: <Products />, orders: <Orders />, bookings: <Bookings />, services: <Services />, discounts: <Discounts />, reviews: <Reviews /> }[section];

  return (
    <section className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 rounded-sm border border-gold bg-surface2 px-4 py-2 text-sm">Orders, bookings and reviews are live from the database. Products, services and discounts are still demo data.</div>
      <div className="grid gap-8 lg:grid-cols-[200px_1fr]">
        <nav className="flex flex-wrap gap-2 lg:flex-col" aria-label="Admin sections">
          {items.map(([k, label]) => (
            <button key={k} type="button" aria-pressed={section === k} onClick={() => setSection(k)}
              className={`rounded-sm px-3 py-2 text-left text-sm ${section === k ? 'bg-accent text-bg' : 'border border-line bg-surface'}`}>{label}</button>
          ))}
          <button type="button" className="rounded-sm border border-line px-3 py-2 text-left text-sm lg:mt-4" onClick={() => { try { sessionStorage.removeItem(SESSION); } catch { /* ignore */ } setOk(false); }}>Sign out</button>
        </nav>
        <div className="min-w-0">{body}</div>
      </div>
    </section>
  );
}

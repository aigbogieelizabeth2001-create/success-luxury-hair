import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../lib/cart';
import { API_BASE } from '../lib/api';
import { BUSINESS, DELIVERY, NIGERIAN_STATES, type DeliveryKey } from '../lib/data';
import { formatNaira } from '../lib/format';

type PaymentKey = 'transfer' | 'cod';

export function BagPage() {
  const cart = useCart();
  const [promoMsg, setPromoMsg] = useState('Demo code: SLH10 (10% off)');
  const [promo, setPromo] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [payment, setPayment] = useState<PaymentKey>('transfer');
  const [done, setDone] = useState<{ no: string; total: number; wa: string } | null>(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', state: '', city: '', notes: '' });
  const set = (k: keyof typeof form) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });

  if (done) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16">
        <div className="panel grid gap-4" role="status">
          <h1 className="text-4xl text-accent">Thank you. Your order is in.</h1>
          <p>Order number <b>{done.no}</b>. Total <b>{formatNaira(done.total)}</b>.</p>
          <p>Send the total to our account. We confirm your order once we see the transfer.</p>
          <p className="font-semibold">Bank: {BUSINESS.bankName}<br />Account name: {BUSINESS.accountName}<br />Account number: {BUSINESS.accountNumber}</p>
          <a className="btn" href={done.wa} target="_blank" rel="noopener noreferrer">Send order to WhatsApp</a>
          <Link to="/shop" className="text-center text-sm text-accent underline">Continue shopping</Link>
        </div>
      </section>
    );
  }

  if (cart.lines.length === 0) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-5xl">Your bag is empty</h1>
        <Link to="/shop" className="btn mt-6">Continue shopping</Link>
      </section>
    );
  }

  const applyPromo = async () => setPromoMsg(await cart.applyPromo(promo));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: string[] = [];
    const phone = form.phone.replace(/\s+/g, '');
    if (!form.name.trim()) errs.push('Enter your full name.');
    if (!/^\+?\d{10,14}$/.test(phone)) errs.push('Enter a valid phone number.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.push('Enter a valid email address.');
    if (!form.address.trim()) errs.push('Enter your delivery address.');
    if (!form.state) errs.push('Choose your state.');
    if (!form.city.trim()) errs.push('Enter your city.');
    setErrors(errs);
    if (errs.length) return;

    // The server checks the prices, discount and stock, and saves the order.
    try {
      const res = await fetch(`${API_BASE}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.lines.map((l) => ({ productSlug: l.productId, quantity: l.qty })),
          delivery: { method: cart.delivery },
          customer: { name: form.name.trim(), phone, email: form.email.trim() },
          address: { line1: form.address.trim(), state: form.state, city: form.city.trim() },
          notes: form.notes.trim() || undefined,
          discountCode: cart.promoCode ?? undefined,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setErrors([body.error ?? 'Could not place your order. Please try again.']);
        return;
      }
      const no: string = body.data.orderNumber;
      const total: number = body.data.totalKobo;
      const items = cart.lines.map((l) => `${l.qty} x ${cart.productFor(l.productId)?.name ?? l.productId}`).join('; ');
      const text = `Hello Success Luxury Hair, I have placed order ${no}: ${items}. Total ${formatNaira(total)}. Name: ${form.name.trim()}, phone: ${phone}.`;
      setDone({ no, total, wa: `https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(text)}` });
      cart.clear();
    } catch {
      setErrors(['Could not reach the server. Please try again, or WhatsApp us.']);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <p className="text-xs uppercase tracking-[0.16em] text-accent">Your order</p>
      <h1 className="mt-2 text-5xl md:text-6xl">Bag and checkout</h1>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.25fr]">
        <div className="panel">
          <h2 className="mb-3 text-3xl text-accent">Items</h2>
          <ul className="divide-y divide-line">
            {cart.lines.map((l) => {
              const p = cart.productFor(l.productId);
              if (!p) return null;
              return (
                <li key={l.productId} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{p.name}</p>
                    <p className="text-sm text-muted">{formatNaira(p.priceKobo)} each</p>
                  </div>
                  <div className="inline-flex items-center rounded-sm border border-line bg-bg">
                    <button type="button" className="h-8 w-8" aria-label={`Decrease ${p.name}`} onClick={() => cart.setQty(p.id, l.qty - 1)}>−</button>
                    <span className="w-7 text-center tabular-nums">{l.qty}</span>
                    <button type="button" className="h-8 w-8" aria-label={`Increase ${p.name}`} onClick={() => cart.setQty(p.id, l.qty + 1)}>+</button>
                  </div>
                  <p className="w-24 text-right font-semibold tabular-nums">{formatNaira(p.priceKobo * l.qty)}</p>
                </li>
              );
            })}
          </ul>

          <div className="mt-5">
            <label className="label" htmlFor="promo">Discount code</label>
            <div className="flex gap-2">
              <input id="promo" className="field" value={promo} onChange={(e) => setPromo(e.target.value)} placeholder="Enter code" autoComplete="off" />
              <button type="button" className="btn-outline" onClick={applyPromo}>Apply</button>
            </div>
            <p className="mt-1 text-sm text-muted" aria-live="polite">{promoMsg}</p>
          </div>

          <dl className="mt-6 grid gap-2 text-[15px]">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums">{formatNaira(cart.subtotalKobo)}</dd></div>
            {cart.discountKobo > 0 && <div className="flex justify-between"><dt className="text-muted">Discount</dt><dd className="tabular-nums">−{formatNaira(cart.discountKobo)}</dd></div>}
            <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd className="tabular-nums">{cart.deliveryKobo === 0 ? 'Free' : formatNaira(cart.deliveryKobo)}</dd></div>
            <div className="mt-2 flex justify-between border-t border-line pt-3 text-lg font-semibold"><dt>Total</dt><dd className="font-script text-2xl text-accent tabular-nums">{formatNaira(cart.totalKobo)}</dd></div>
          </dl>
        </div>

        <form onSubmit={submit} noValidate className="panel grid gap-4" aria-label="Delivery details">
          <h2 className="text-3xl text-accent">Delivery details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="c_name">Full name</label><input id="c_name" className="field" autoComplete="name" value={form.name} onChange={set('name')} /></div>
            <div><label className="label" htmlFor="c_phone">Phone</label><input id="c_phone" type="tel" className="field" autoComplete="tel" value={form.phone} onChange={set('phone')} /></div>
          </div>
          <div><label className="label" htmlFor="c_email">Email</label><input id="c_email" type="email" className="field" autoComplete="email" value={form.email} onChange={set('email')} /></div>
          <div><label className="label" htmlFor="c_address">Delivery address</label><textarea id="c_address" rows={2} className="field" autoComplete="street-address" value={form.address} onChange={set('address')} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="c_state">State</label>
              <select id="c_state" className="field" value={form.state} onChange={set('state')}>
                <option value="">Choose a state</option>
                {NIGERIAN_STATES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div><label className="label" htmlFor="c_city">City</label><input id="c_city" className="field" autoComplete="address-level2" value={form.city} onChange={set('city')} /></div>
          </div>

          <fieldset className="grid gap-1 rounded-sm border border-line p-3">
            <legend className="px-1 text-sm text-muted">Delivery method</legend>
            {(Object.keys(DELIVERY) as DeliveryKey[]).map((k) => (
              <label key={k} className="flex items-center gap-3 py-1.5">
                <input type="radio" name="delivery" className="accent-[#8B6A33]" checked={cart.delivery === k} onChange={() => cart.setDelivery(k)} />
                <span className="flex flex-1 justify-between">{DELIVERY[k].label} <b className="font-medium text-accent">{DELIVERY[k].feeKobo === 0 ? 'Free' : formatNaira(DELIVERY[k].feeKobo)}</b></span>
              </label>
            ))}
          </fieldset>

          <fieldset className="grid gap-1 rounded-sm border border-line p-3">
            <legend className="px-1 text-sm text-muted">Payment</legend>
            <label className="flex items-center gap-3 py-1.5">
              <input type="radio" name="payment" className="accent-[#8B6A33]" checked={payment === 'transfer'} onChange={() => setPayment('transfer')} />
              <span className="flex flex-1 justify-between">Bank or mobile transfer <b className="font-medium text-accent">We confirm</b></span>
            </label>
            {/* Set to false to hide cash on delivery until you confirm it is available. */}
            {false && (
              <label className="flex items-center gap-3 py-1.5">
                <input type="radio" name="payment" className="accent-[#8B6A33]" checked={payment === 'cod'} onChange={() => setPayment('cod')} />
                <span className="flex flex-1 justify-between">Cash on delivery</span>
              </label>
            )}
          </fieldset>

          <div><label className="label" htmlFor="c_notes">Order notes (optional)</label><textarea id="c_notes" rows={2} className="field" value={form.notes} onChange={set('notes')} /></div>
          {errors.length > 0 && <p className="text-sm text-[#A4402F]" role="alert">{errors.join(' ')}</p>}
          <button className="btn w-full" type="submit">Place order</button>
          <p className="text-sm text-muted">Delivery fees and the discount code are placeholders until you confirm your rules.</p>
        </form>
      </div>
    </section>
  );
}

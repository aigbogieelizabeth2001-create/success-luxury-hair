import { useState, type FormEvent } from 'react';
import { trackOrder, type TrackedOrder } from '../lib/api';
import { formatNaira } from '../lib/format';

// The steps a customer goes through, in order.
const STEPS: { status: string; label: string }[] = [
  { status: 'PENDING_PAYMENT', label: 'Order received, awaiting transfer' },
  { status: 'PAYMENT_CONFIRMED', label: 'Payment confirmed' },
  { status: 'PACKED', label: 'Packed' },
  { status: 'OUT_FOR_DELIVERY', label: 'Out for delivery' },
  { status: 'DELIVERED', label: 'Delivered' },
];

export function TrackPage() {
  const [orderNumber, setOrderNumber] = useState('');
  const [email, setEmail] = useState('');
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      setOrder(await trackOrder(orderNumber.trim().toUpperCase(), email.trim()));
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : 'Could not find that order.');
    } finally {
      setBusy(false);
    }
  };

  const currentIndex = order ? STEPS.findIndex((s) => s.status === order.status) : -1;

  return (
    <section className="mx-auto grid max-w-5xl gap-6 px-4 py-12 md:grid-cols-2">
      <form onSubmit={submit} noValidate className="panel grid gap-4 self-start">
        <h1 className="text-4xl text-accent">Track your order</h1>
        <p className="text-sm text-muted">Enter the order number from your confirmation and the email you used to order.</p>
        <div><label className="label" htmlFor="orderNo">Order number</label><input id="orderNo" className="field" placeholder="SLH-12345" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} /></div>
        <div><label className="label" htmlFor="trackEmail">Email used for the order</label><input id="trackEmail" type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        {error && <p className="text-sm text-[#A4402F]" role="alert">{error}</p>}
        <button className="btn" type="submit" disabled={busy}>{busy ? 'Looking up…' : 'Track order'}</button>
      </form>

      {order && (
        <div className="panel" aria-live="polite">
          <h2 className="text-3xl text-accent">Order {order.orderNumber}</h2>
          {order.status === 'CANCELLED' ? (
            <p className="mt-4">This order was cancelled. Contact us on WhatsApp if you have questions.</p>
          ) : (
            <ol className="mt-5 grid">
              {STEPS.map((s, i) => (
                <li key={s.status} className={`relative pb-5 pl-8 ${i <= currentIndex ? 'text-ink' : 'text-muted'}`}>
                  <span className={`absolute left-0 top-1 h-4 w-4 rounded-full border ${i <= currentIndex ? 'border-accent bg-accent' : 'border-line bg-bg'}`} />
                  <strong className="block font-medium">{s.label}</strong>
                </li>
              ))}
            </ol>
          )}
          <div className="mt-2 grid gap-1 text-sm text-muted">
            <p>{order.items.map((i) => `${i.quantity} x ${i.name}`).join('; ')}</p>
            <p>Total: {formatNaira(order.totalKobo)}</p>
            <p>Delivery to {order.deliveryCity}, {order.deliveryState}</p>
          </div>
        </div>
      )}
    </section>
  );
}

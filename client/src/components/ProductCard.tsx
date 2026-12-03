import { Link } from 'react-router-dom';
import { useState, type FormEvent } from 'react';
import { useCart } from '../lib/cart';
import type { Product } from '../lib/data';
import { formatNaira } from '../lib/format';

export function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [phone, setPhone] = useState('');
  const [notifyMsg, setNotifyMsg] = useState('');

  const out = product.stock === 0;
  const low = product.stock > 0 && product.stock <= 4;
  const percentOff = product.compareAtKobo ? Math.round((1 - product.priceKobo / product.compareAtKobo) * 100) : 0;

  const onAdd = () => {
    add(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 900);
  };

  const onNotify = (e: FormEvent) => {
    e.preventDefault();
    // Demo only: the sign-up is not stored until the backend exists.
    setNotifyMsg(/^\+?\d{10,14}$/.test(phone.replace(/\s+/g, '')) ? 'Saved. We will message you when this is back.' : 'Enter a valid WhatsApp number.');
  };

  return (
    <article className="flex flex-col">
      <div className="relative aspect-[3/4] overflow-hidden rounded-sm" style={{ background: product.bg }}>
        {product.image && <img src={product.image} alt={product.name} onError={(e) => { e.currentTarget.style.display = 'none'; }} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
        {percentOff > 0 && <span className="absolute right-3 top-3 rounded-full bg-gold px-3 py-1 text-xs font-semibold text-bg">{percentOff}% OFF</span>}
        {out && <span className="absolute left-3 top-3 rounded-full bg-[#A4402F] px-3 py-1 text-xs font-semibold text-bg">Out of stock</span>}
      </div>
      <h3 className="mt-3 font-sans text-lg font-medium leading-snug"><Link to={`/product/${product.id}`} className="hover:text-accent">{product.name}</Link></h3>
      <p className="text-sm text-muted">{product.category}{product.texture ? ` · ${product.texture}` : ''}</p>
      <div className="mt-1 flex items-baseline gap-3">
        <span className="font-semibold tabular-nums">{formatNaira(product.priceKobo)}</span>
        {product.compareAtKobo && <span className="text-sm text-muted line-through tabular-nums">{formatNaira(product.compareAtKobo)}</span>}
      </div>
      <p className={`mt-1 text-xs ${low ? 'font-semibold text-gold' : 'text-muted'}`}>
        {out ? 'Currently unavailable' : low ? `Only ${product.stock} left` : 'In stock'}
      </p>


      {out ? (
        <>
          <button type="button" className="btn-outline mt-3 w-full" onClick={() => setNotifyOpen((o) => !o)}>Notify me</button>
          {notifyOpen && (
            <form onSubmit={onNotify} className="mt-2 grid gap-2">
              <input className="field" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Your WhatsApp number" aria-label="WhatsApp number for restock alert" />
              <button className="btn" type="submit">Tell me when it is back</button>
              {notifyMsg && <p className="text-xs text-muted" role="status">{notifyMsg}</p>}
            </form>
          )}
        </>
      ) : (
        <button type="button" className="btn-outline mt-3 w-full" onClick={onAdd}>{added ? 'Added' : 'Add to cart'}</button>
      )}
    </article>
  );
}

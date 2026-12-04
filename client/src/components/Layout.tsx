import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState, type FormEvent } from 'react';
import { endBusy, startBusy } from '../lib/busy';
import { LoadingOverlay } from './LoadingOverlay';
import { useCart } from '../lib/cart';
import { BUSINESS } from '../lib/data';

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 whitespace-nowrap font-script text-2xl font-semibold">
      <svg width="30" height="30" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="text-accent" aria-hidden="true">
        <circle cx="20" cy="20" r="18" /><path d="M12 28V17C12 12 16 9 20 9C24 9 28 12 28 17V28" /><path d="M16 24C18 22 22 22 24 24" /><path d="M15 12L17 15L20 11L23 15L25 12" />
      </svg>
      <span>Success <em className="text-accent">Luxury</em> Hair</span>
    </Link>
  );
}

const navClass = ({ isActive }: { isActive: boolean }) =>
  `text-sm font-medium tracking-wide ${isActive ? 'text-accent' : 'text-muted hover:text-ink'}`;

export function Layout() {
  const { count } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [q, setQ] = useState('');

  // Briefly shows "please wait" when a new page opens.
  useEffect(() => {
    startBusy();
    let done = false;
    const t = setTimeout(() => { if (!done) { done = true; endBusy(); } }, 350);
    return () => {
      clearTimeout(t);
      if (!done) { done = true; endBusy(); }
    };
  }, [location.pathname]);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    navigate(q.trim() ? `/shop?q=${encodeURIComponent(q.trim())}` : '/shop');
  };

  return (
    <div className="min-h-screen">
      <div className="bg-accent px-3 py-2.5 text-center text-sm text-bg">
        Sample announcement: new season bundles, free delivery over ₦100,000 in Lagos
      </div>

      <header className="sticky top-0 z-20 border-b border-line bg-bg">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
          <Logo />
          <form onSubmit={onSearch} className="order-3 w-full md:order-none md:w-auto md:flex-1 md:max-w-md">
            <label className="sr-only" htmlFor="search">Search products</label>
            <input id="search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search wigs, closures, bundles" className="field rounded-full" />
          </form>
          <nav className="flex items-center gap-5" aria-label="Main">
            <NavLink to="/shop" className={navClass}>Shop</NavLink>
            <NavLink to="/book" className={navClass}>Book</NavLink>
            <NavLink to="/track" className={navClass}>Track</NavLink>
            <NavLink to="/account" className={navClass}>Account</NavLink>
            {/* Only shown in a browser tab where the admin has signed in. */}
            {(() => { try { return !!sessionStorage.getItem('slh-admin-token'); } catch { return false; } })() && <NavLink to="/admin" className={navClass}>Admin</NavLink>}
            <Link to="/bag" className="rounded-sm border border-line bg-surface px-3 py-1.5 text-sm" aria-label={`Bag, ${count} items`}>
              Bag <b className="ml-1 text-accent">{count}</b>
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <LoadingOverlay />

      <Footer />

      <a
        href={`https://wa.me/${BUSINESS.whatsapp}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with us on WhatsApp"
        className="fixed bottom-4 right-4 z-30 grid h-12 w-12 place-items-center rounded-full bg-[#25D366] text-[#0B2A14] shadow-lg"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z" />
        </svg>
      </a>
    </div>
  );
}

function Footer() {
  return (
    <footer className="mt-16 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-muted">Wigs, closures and frontals, plus salon sessions. Delivered across Nigeria.</p>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-accent">Follow us</h4>
          <ul className="space-y-2 text-sm">
            <li><a className="text-ink hover:text-accent" href={BUSINESS.instagram} target="_blank" rel="noopener noreferrer">Instagram <span className="text-muted">@successluxury_hairs1</span></a></li>
            <li><a className="text-ink hover:text-accent" href={BUSINESS.tiktok} target="_blank" rel="noopener noreferrer">TikTok <span className="text-muted">success luxury Hair's</span></a></li>
            <li><a className="text-ink hover:text-accent" href={`https://wa.me/${BUSINESS.whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp <span className="text-muted">08107320860</span></a></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-accent">Help</h4>
          <ul className="space-y-2 text-sm">
            <li><Link className="text-ink hover:text-accent" to="/shop">Shop</Link></li>
            <li><Link className="text-ink hover:text-accent" to="/book">Book a session</Link></li>
            <li><Link className="text-ink hover:text-accent" to="/track">Track an order</Link></li>
            <li><Link className="text-ink hover:text-accent" to="/shipping">Shipping and delivery</Link></li>
            <li><Link className="text-ink hover:text-accent" to="/returns">Returns and exchanges</Link></li>
            <li><Link className="text-ink hover:text-accent" to="/faq">FAQ</Link></li>
            <li><Link className="text-ink hover:text-accent" to="/about">About us</Link></li>
            <li><Link className="text-ink hover:text-accent" to="/contact">Contact us</Link></li>
            <li><Link className="text-ink hover:text-accent" to="/privacy">Privacy policy</Link></li>
            <li><Link className="text-ink hover:text-accent" to="/terms">Terms of service</Link></li>
          </ul>
        </div>
        <p className="text-xs text-muted sm:col-span-2 lg:col-span-3">© Success Luxury Hair. All rights reserved.</p>
      </div>
    </footer>
  );
}

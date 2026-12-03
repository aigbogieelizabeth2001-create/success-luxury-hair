import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { useAccount, SAMPLE_ORDERS } from '../lib/account';
import { NIGERIAN_STATES, PRODUCTS } from '../lib/data';
import { formatNaira } from '../lib/format';

const DEMO_NOTE = 'Demo account: details are saved in this browser only. Sign-in is not secure until the backend is connected.';

function AuthForms() {
  const { signIn } = useAccount();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError('Enter a valid email address.'); return; }
    if (mode === 'forgot') { setSent(true); setError(''); return; }
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    if (mode === 'register' && !name.trim()) { setError('Enter your full name.'); return; }
    setError('');
    signIn(email.trim(), mode === 'register' ? name : undefined);
  };

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-6 flex gap-2" role="tablist" aria-label="Account">
        {(['login', 'register'] as const).map((m) => (
          <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setError(''); setSent(false); }}
            className={`flex-1 rounded-sm border px-3 py-2 text-sm ${mode === m ? 'border-accent bg-accent text-bg' : 'border-line bg-surface'}`}>
            {m === 'login' ? 'Log in' : 'Create account'}
          </button>
        ))}
      </div>
      <form onSubmit={submit} noValidate className="panel grid gap-4">
        <h1 className="text-4xl text-accent">{mode === 'login' ? 'Welcome back' : mode === 'register' ? 'Create your account' : 'Reset password'}</h1>
        {mode === 'register' && (
          <div><label className="label" htmlFor="a_name">Full name</label><input id="a_name" className="field" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></div>
        )}
        <div><label className="label" htmlFor="a_email">Email</label><input id="a_email" type="email" className="field" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        {mode !== 'forgot' && (
          <div><label className="label" htmlFor="a_pass">Password</label><input id="a_pass" type="password" className="field" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        )}
        {error && <p className="text-sm text-[#A4402F]" role="alert">{error}</p>}
        {sent && <p className="text-sm" role="status">If an account exists for this email, a reset link will be sent. (Demo: no email is sent yet.)</p>}
        <button className="btn w-full" type="submit">{mode === 'login' ? 'Log in' : mode === 'register' ? 'Create account' : 'Send reset link'}</button>
        <div className="flex justify-between text-sm">
          {mode === 'login' ? <button type="button" className="text-accent underline" onClick={() => setMode('forgot')}>Forgot password?</button> : <span />}
          {mode === 'forgot' && <button type="button" className="text-accent underline" onClick={() => setMode('login')}>Back to log in</button>}
        </div>
        <p className="text-xs text-muted">{DEMO_NOTE}</p>
      </form>
    </div>
  );
}

function Dashboard() {
  const acc = useAccount();
  const [tab, setTab] = useState<'orders' | 'wishlist' | 'profile' | 'addresses'>('orders');
  const p = acc.profile!;
  const [profileForm, setProfileForm] = useState(p);
  const [saved, setSaved] = useState(false);
  const [addr, setAddr] = useState({ label: 'Home', line1: '', city: '', state: '' });
  const [addrError, setAddrError] = useState('');
  const wished = PRODUCTS.filter((x) => acc.wishlist.includes(x.id));

  const saveProfile = (e: FormEvent) => { e.preventDefault(); acc.updateProfile(profileForm); setSaved(true); setTimeout(() => setSaved(false), 1500); };
  const addAddress = (e: FormEvent) => {
    e.preventDefault();
    if (!addr.line1.trim() || !addr.city.trim() || !addr.state) { setAddrError('Enter the address, city and state.'); return; }
    acc.addAddress(addr); setAddr({ label: 'Home', line1: '', city: '', state: '' }); setAddrError('');
  };

  const tabs = [['orders', 'Orders'], ['wishlist', 'Wishlist'], ['addresses', 'Addresses'], ['profile', 'Profile']] as const;

  return (
    <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
      <aside>
        <p className="text-lg">Hello, <span className="font-medium">{p.name}</span></p>
        <nav className="mt-4 grid gap-1" aria-label="Account sections">
          {tabs.map(([k, label]) => (
            <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}
              className={`rounded-sm px-3 py-2 text-left text-sm ${tab === k ? 'bg-surface2 font-medium' : 'hover:bg-surface'}`}>{label}</button>
          ))}
          <button type="button" className="mt-4 rounded-sm border border-line px-3 py-2 text-left text-sm" onClick={acc.signOut}>Log out</button>
        </nav>
        <p className="mt-6 text-xs text-muted">{DEMO_NOTE}</p>
      </aside>

      <div>
        {tab === 'orders' && (
          <div className="grid gap-4">
            <h2 className="text-4xl text-accent">Your orders</h2>
            <p className="text-sm text-muted">Sample orders for development. Real orders will appear here once connected.</p>
            {SAMPLE_ORDERS.map((o) => (
              <div key={o.id} className="panel flex flex-wrap items-center justify-between gap-3">
                <div><p className="font-medium">{o.id}</p><p className="text-sm text-muted">{o.date}</p></div>
                <p className="tabular-nums">{formatNaira(o.total)}</p>
                <span className="rounded-full bg-surface2 px-3 py-1 text-sm">{o.status}</span>
                <Link to="/track" className="text-sm text-accent underline">Track</Link>
              </div>
            ))}
          </div>
        )}

        {tab === 'wishlist' && (
          <div className="grid gap-4">
            <h2 className="text-4xl text-accent">Wishlist</h2>
            {wished.length === 0 ? (
              <p className="text-muted">Nothing saved yet. Tap "Add to wishlist" on any product page.</p>
            ) : (
              <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3">
                {wished.map((x) => <ProductCard key={x.id} product={x} />)}
              </div>
            )}
          </div>
        )}

        {tab === 'addresses' && (
          <div className="grid gap-6">
            <h2 className="text-4xl text-accent">Saved addresses</h2>
            {acc.addresses.length === 0 && <p className="text-muted">No saved addresses yet.</p>}
            <ul className="grid gap-3">
              {acc.addresses.map((a) => (
                <li key={a.id} className="panel flex items-start justify-between gap-3">
                  <div><p className="font-medium">{a.label}</p><p className="text-sm">{a.line1}, {a.city}, {a.state}</p></div>
                  <button type="button" className="text-sm text-accent underline" onClick={() => acc.removeAddress(a.id)}>Remove</button>
                </li>
              ))}
            </ul>
            <form onSubmit={addAddress} noValidate className="panel grid gap-4 sm:grid-cols-2">
              <h3 className="text-2xl text-accent sm:col-span-2">Add an address</h3>
              <div><label className="label" htmlFor="ad_label">Label</label><input id="ad_label" className="field" value={addr.label} onChange={(e) => setAddr({ ...addr, label: e.target.value })} /></div>
              <div><label className="label" htmlFor="ad_line1">Street address</label><input id="ad_line1" className="field" value={addr.line1} onChange={(e) => setAddr({ ...addr, line1: e.target.value })} /></div>
              <div><label className="label" htmlFor="ad_city">City</label><input id="ad_city" className="field" value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} /></div>
              <div><label className="label" htmlFor="ad_state">State</label>
                <select id="ad_state" className="field" value={addr.state} onChange={(e) => setAddr({ ...addr, state: e.target.value })}>
                  <option value="">Choose a state</option>
                  {NIGERIAN_STATES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              {addrError && <p className="text-sm text-[#A4402F] sm:col-span-2" role="alert">{addrError}</p>}
              <button className="btn sm:col-span-2" type="submit">Save address</button>
            </form>
          </div>
        )}

        {tab === 'profile' && (
          <form onSubmit={saveProfile} noValidate className="panel grid max-w-xl gap-4">
            <h2 className="text-4xl text-accent">Your profile</h2>
            <div><label className="label" htmlFor="pf_name">Full name</label><input id="pf_name" className="field" value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} /></div>
            <div><label className="label" htmlFor="pf_email">Email</label><input id="pf_email" type="email" className="field" value={profileForm.email} onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} /></div>
            <div><label className="label" htmlFor="pf_phone">Phone</label><input id="pf_phone" type="tel" className="field" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} /></div>
            <button className="btn w-fit" type="submit">{saved ? 'Saved' : 'Save changes'}</button>
          </form>
        )}
      </div>
    </div>
  );
}

export function AccountPage() {
  const { signedIn } = useAccount();
  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      {signedIn ? <Dashboard /> : <AuthForms />}
    </section>
  );
}

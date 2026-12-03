import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { fetchProducts } from '../lib/api';
import { CATEGORIES, PRODUCTS, type Product } from '../lib/data';

const TEXTURES = ['Straight', 'Body wave', 'Deep wave', 'Water wave', 'Curly', 'Kinky straight', 'Pixie', 'Any'];

function Checkboxes({ title, options, value, onChange }: { title: string; options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="mb-7">
      <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-accent">{title}</h4>
      <div className="space-y-2">
        {options.map((o) => (
          <label key={o} className="flex cursor-pointer items-center gap-3 text-[15px]">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#8B6A33]"
              checked={value.includes(o)}
              onChange={(e) => onChange(e.target.checked ? [...value, o] : value.filter((x) => x !== o))}
            />
            {o}
          </label>
        ))}
      </div>
    </div>
  );
}

export function ShopPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const [cats, setCats] = useState<string[]>([]);
  const [texs, setTexs] = useState<string[]>([]);
  const [inStock, setInStock] = useState(false);
  const [sort, setSort] = useState<'new' | 'low' | 'high'>('new');
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [status, setStatus] = useState<'loading' | 'live' | 'sample'>('loading');

  useEffect(() => {
    fetchProducts()
      .then((list) => { setProducts(list); setStatus('live'); })
      .catch(() => setStatus('sample')); // backend not running: show the built-in sample list
  }, []);

  const list = useMemo(() => {
    const needle = q.toLowerCase();
    const filtered = products.filter((p) =>
      (!cats.length || cats.includes(p.category)) &&
      (!texs.length || texs.includes(p.texture ?? 'Any')) &&
      (!inStock || p.stock > 0) &&
      (!needle || p.name.toLowerCase().includes(needle) || p.category.toLowerCase().includes(needle)));
    if (sort === 'low') filtered.sort((a, b) => a.priceKobo - b.priceKobo);
    if (sort === 'high') filtered.sort((a, b) => b.priceKobo - a.priceKobo);
    return filtered;
  }, [q, cats, texs, inStock, sort, products]);

  const activeChips = [...cats, ...texs];
  const clearAll = () => { setCats([]); setTexs([]); setInStock(false); setParams({}); };

  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <p className="text-sm text-muted">Home / <span className="text-accent">Shop</span></p>
      <h1 className="mt-2 text-5xl md:text-6xl">Shop All Products</h1>
      <p className="mt-3 max-w-xl text-muted">Wigs, closures, frontals and care. Filter by category, texture and stock, then book an installation with your wig.</p>
      {status === 'loading' && <p className="mt-4 text-sm text-muted">Loading products…</p>}
      {status === 'sample' && <p className="mt-4 text-sm text-[#A4402F]">Could not reach the server, so sample products are shown.</p>}

      <div className="mt-10 grid gap-10 lg:grid-cols-[220px_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">
          <Checkboxes title="Category" options={CATEGORIES} value={cats} onChange={setCats} />
          <Checkboxes title="Texture" options={TEXTURES} value={texs} onChange={setTexs} />
          <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-accent">Availability</h4>
          <label className="flex items-center gap-3"><input type="checkbox" className="h-4 w-4 accent-[#8B6A33]" checked={inStock} onChange={(e) => setInStock(e.target.checked)} /> In stock only</label>
        </aside>

        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="font-script text-3xl text-accent" aria-live="polite">{list.length} {list.length === 1 ? 'product' : 'products'}</p>
            <select className="field w-auto" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort products">
              <option value="new">Newest</option>
              <option value="low">Price: low to high</option>
              <option value="high">Price: high to low</option>
            </select>
          </div>

          {activeChips.length > 0 && (
            <div className="mb-6 flex flex-wrap gap-2">
              {activeChips.map((c) => <span key={c} className="rounded-sm border border-line bg-surface px-3 py-1 text-sm">{c}</span>)}
              <button type="button" className="px-1 text-sm text-accent underline" onClick={clearAll}>Clear all</button>
            </div>
          )}

          {list.length === 0 ? (
            <div className="rounded-sm border border-dashed border-line p-10 text-center text-muted">
              No products match. <button className="text-accent underline" onClick={clearAll}>Clear filters</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 xl:grid-cols-4">
              {list.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

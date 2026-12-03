import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { useAccount } from '../lib/account';
import { fetchProduct, fetchReviews, loadProducts, loadServices, submitReview, type PublicReview } from '../lib/api';
import { useCart } from '../lib/cart';
import { PRODUCTS, SERVICES, type Product, type Service } from '../lib/data';
import { formatNaira } from '../lib/format';
import { detailFor } from '../lib/productDetails';

export function ProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { add } = useCart();
  // Start with the sample product so the page shows at once, then replace it with the database version.
  const [product, setProduct] = useState(() => PRODUCTS.find((p) => p.id === id));
  useEffect(() => {
    if (!id) return;
    fetchProduct(id)
      .then(setProduct)
      .catch(() => { /* backend off or product missing: keep the sample */ });
  }, [id]);
  const photo = 0; // only the main photo or video is shown
  const [length, setLength] = useState<number | ''>('');
  const [colour, setColour] = useState('');
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const { wishlist, toggleWishlist } = useAccount();
  const [services, setServices] = useState<Service[]>(SERVICES);
  const [allProducts, setAllProducts] = useState<Product[]>(PRODUCTS);
  useEffect(() => { loadServices().then(setServices); loadProducts().then(setAllProducts); }, []);
  const [reviewData, setReviewData] = useState<{ average: number | null; count: number; reviews: PublicReview[] } | null>(null);
  useEffect(() => {
    if (!id) return;
    fetchReviews(id).then(setReviewData).catch(() => setReviewData(null));
  }, [id]);
  const saved = product ? wishlist.includes(product.id) : false;

  const related = useMemo(
    () => allProducts.filter((p) => p.id !== id).sort((a, b) => (a.category === product?.category ? -1 : 1) - (b.category === product?.category ? -1 : 1)).slice(0, 4),
    [id, product, allProducts],
  );

  if (!product) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="text-5xl">Product not found</h1>
        <Link to="/shop" className="btn mt-6">Back to shop</Link>
      </section>
    );
  }

  const detail = detailFor(product);
  const out = product.stock === 0;
  const install = product.installServiceId ? services.find((s) => s.id === product.installServiceId) : undefined;
  const rating = reviewData?.average ?? 0;
  const videoSrc = product.id === 'bone-straight-24-lace-front' ? '/media/black-straight-wig.mp4' : undefined;
  const photos = [product.bg, 'linear-gradient(160deg,#D6C3A6,#6E5540)', 'linear-gradient(160deg,#B99C7E,#43321F)'];

  const addToBag = () => {
    for (let i = 0; i < qty; i++) add(product);
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8">
      <p className="text-sm text-muted">
        <Link to="/shop" className="hover:text-accent">Shop</Link> / {product.category} / <span className="text-accent">{product.name}</span>
      </p>

      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <div>
          {photo === 0 && videoSrc ? (
            <video
              className="aspect-[3/4] w-full rounded-sm object-cover"
              src={videoSrc}
              poster="/media/black-straight-wig-poster.jpg"
              autoPlay
              muted
              loop
              playsInline
              controls
              aria-label={`${product.name} video`}
            />
          ) : (
            <div className="relative aspect-[3/4] overflow-hidden rounded-sm" style={{ background: photos[photo] }} role="img" aria-label={`${product.name}, photo ${photo + 1}`}>
              {product.image && <img src={product.image} alt={`${product.name}, photo ${photo + 1}`} onError={(e) => { e.currentTarget.style.display = 'none'; }} className="absolute inset-0 h-full w-full object-cover" />}
              <span className="absolute bottom-3 left-3 rounded-sm bg-bg/80 px-2 py-1 text-xs text-muted">Photo placeholder</span>
            </div>
          )}

        </div>

        <div>
          <h1 className="text-4xl md:text-5xl">{product.name}</h1>
          <p className="mt-2 text-sm text-muted" aria-label={`Rated ${rating.toFixed(1)} out of 5`}>
            {'★'.repeat(Math.round(rating))}<span className="text-line">{'★'.repeat(5 - Math.round(rating))}</span> <span className="ml-1">{reviewData?.average ? reviewData.average.toFixed(1) : 'No ratings yet'} ({reviewData?.count ?? 0} {reviewData?.count === 1 ? 'review' : 'reviews'})</span>
          </p>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-2xl font-semibold tabular-nums">{formatNaira(product.priceKobo)}</span>
            {product.compareAtKobo && <span className="text-muted line-through tabular-nums">{formatNaira(product.compareAtKobo)}</span>}
          </div>
          <p className={`mt-1 text-sm ${out ? 'text-[#A4402F]' : product.stock <= 4 ? 'font-semibold text-gold' : 'text-muted'}`}>
            {out ? 'Currently unavailable' : product.stock <= 4 ? `Only ${product.stock} left` : 'In stock'}
          </p>

          <p className="mt-5 text-[15px] leading-relaxed text-ink/90">{detail.description}</p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {detail.lengths.length > 0 && (
              <div>
                <label className="label" htmlFor="length">Length (inches)</label>
                <select id="length" className="field" value={length} onChange={(e) => setLength(e.target.value ? Number(e.target.value) : '')}>
                  <option value="">Choose a length</option>
                  {detail.lengths.map((l) => <option key={l} value={l}>{l}"</option>)}
                </select>
              </div>
            )}
            {detail.colors.length > 0 && (
              <div>
                <label className="label" htmlFor="colour">Colour</label>
                <select id="colour" className="field" value={colour} onChange={(e) => setColour(e.target.value)}>
                  <option value="">Choose a colour</option>
                  {detail.colors.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
            )}
            <div>
              <span className="label">Quantity</span>
              <div className="inline-flex items-center rounded-sm border border-line bg-bg">
                <button type="button" className="h-10 w-10" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
                <span className="w-10 text-center tabular-nums" aria-live="polite">{qty}</span>
                <button type="button" className="h-10 w-10" aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}>+</button>
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <button type="button" className="btn-outline" disabled={out} onClick={() => { addToBag(); setAdded(true); setTimeout(() => setAdded(false), 1200); }}>
              {added ? 'Added to bag' : 'Add to cart'}
            </button>
            <button type="button" className="btn" disabled={out} onClick={() => { addToBag(); navigate('/bag'); }}>Buy now</button>
          </div>
          <button type="button" className="mt-3 text-sm text-accent underline" aria-pressed={saved} onClick={() => product && toggleWishlist(product.id)}>
            {saved ? 'Saved to wishlist' : 'Add to wishlist'} <span className="text-muted">(saved in this browser)</span>
          </button>

          {install && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-sm bg-surface2 px-4 py-3 text-sm">
              <span>Installation: {install.name} {formatNaira(install.priceKobo)}</span>
              <Link to={`/book?service=${install.id}`} className="text-accent underline">Book install</Link>
            </div>
          )}

          <dl className="mt-8 divide-y divide-line border-y border-line text-sm">
            {Object.entries(detail.specs).map(([k, v]) => (
              <div key={k} className="flex justify-between py-2.5"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        </div>
      </div>

      <section className="mt-16" aria-labelledby="reviews-h">
        <h2 id="reviews-h" className="text-4xl">Reviews</h2>
        {reviewData && reviewData.reviews.length === 0 && <p className="mt-2 text-muted">No reviews yet. Be the first to review this product after your order is delivered.</p>}
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {(reviewData?.reviews ?? []).map((r) => (
            <li key={r.id} className="panel">
              <p className="text-accent" aria-label={`${r.rating} out of 5`}>{'★'.repeat(r.rating)}<span className="text-line">{'★'.repeat(5 - r.rating)}</span></p>
              <p className="mt-2">{r.body}</p>
              <p className="mt-2 text-sm text-muted">{r.authorName} · {new Date(r.createdAt).toLocaleDateString('en-NG')}</p>
            </li>
          ))}
        </ul>
        <ReviewForm productSlug={product.id} />
      </section>

      <section className="mt-16" aria-labelledby="related-h">
        <h2 id="related-h" className="mb-6 text-4xl">You may also like</h2>
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
          {related.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>
    </section>
  );
}

// Only customers with a delivered order can review, using the email from that order.
function ReviewForm({ productSlug }: { productSlug: string }) {
  const [f, setF] = useState({ orderNumber: '', email: '', authorName: '', rating: '5', body: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const set = (k: keyof typeof f, v: string) => setF({ ...f, [k]: v });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr(''); setMsg('');
    try {
      const text = await submitReview({ ...f, productSlug, rating: Number(f.rating) });
      setMsg(text);
      setF({ orderNumber: '', email: '', authorName: '', rating: '5', body: '' });
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'Could not send your review.');
    }
  };
  return (
    <form onSubmit={submit} className="panel mt-8 grid max-w-2xl gap-4">
      <h3 className="text-3xl text-accent">Write a review</h3>
      <p className="text-sm text-muted">Available once your order has been delivered. Use the order number and email from your order.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="rv_order">Order number</label><input id="rv_order" className="field" placeholder="SLH-12345" value={f.orderNumber} onChange={(e) => set('orderNumber', e.target.value)} /></div>
        <div><label className="label" htmlFor="rv_email">Email used for the order</label><input id="rv_email" type="email" className="field" value={f.email} onChange={(e) => set('email', e.target.value)} /></div>
        <div><label className="label" htmlFor="rv_name">Your name</label><input id="rv_name" className="field" value={f.authorName} onChange={(e) => set('authorName', e.target.value)} /></div>
        <div><label className="label" htmlFor="rv_rating">Rating</label>
          <select id="rv_rating" className="field" value={f.rating} onChange={(e) => set('rating', e.target.value)}>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} {n === 1 ? 'star' : 'stars'}</option>)}
          </select>
        </div>
      </div>
      <div><label className="label" htmlFor="rv_body">Your review</label><textarea id="rv_body" rows={3} className="field" value={f.body} onChange={(e) => set('body', e.target.value)} /></div>
      {err && <p className="text-sm text-[#A4402F]" role="alert">{err}</p>}
      {msg && <p className="text-sm" role="status">{msg}</p>}
      <button className="btn w-fit" type="submit">Send review</button>
    </form>
  );
}

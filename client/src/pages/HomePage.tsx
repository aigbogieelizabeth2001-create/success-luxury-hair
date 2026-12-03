import { Link } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { PRODUCTS } from '../lib/data';

export function HomePage() {
  const picks = PRODUCTS.slice(0, 4);
  return (
    <>
      <section className="bg-gradient-to-b from-surface to-bg">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 md:grid-cols-2 md:py-20">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-accent">Wigs · Extensions · Care</p>
            <h1 className="mt-3 text-5xl font-medium md:text-7xl">Your Crown, <em className="text-accent">Your Luxury</em></h1>
            <p className="mt-5 max-w-md text-lg text-muted">Premium wigs, closures and frontals for every texture and length, plus salon sessions you can book online. Delivered across Nigeria.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/shop" className="btn">Shop now</Link>
              <Link to="/book" className="btn-outline">Book a session</Link>
            </div>
          </div>
          <img
            className="aspect-[4/5] w-full rounded-sm border border-line object-cover object-[center_30%]"
            src="/media/hero-model.webp"
            alt="Model wearing a long, straight, black lace-front wig"
            width={480}
            height={270}
          />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14">
        <div className="mb-8 flex items-end justify-between gap-4">
          <h2 className="text-4xl md:text-5xl">Picked for you</h2>
          <Link to="/shop" className="text-sm text-accent underline">View all</Link>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
          {picks.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      <section className="bg-surface py-16 text-center">
        <h2 className="text-5xl md:text-6xl text-accent">Have Something Specific in Mind?</h2>
        <p className="mx-auto mt-4 max-w-md text-muted">Send us a length, colour and texture and we will quote it.</p>
        <Link to="/book" className="btn mt-7">Start a custom order</Link>
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-14 md:grid-cols-3">
        {[
          ['Pay by transfer', 'Send to our account, then we confirm your order by hand.'],
          ['Delivery across Nigeria', 'Lagos same-week delivery, other states by courier.'],
          ['Honest hair', 'Clear descriptions of length, texture and care.'],
        ].map(([t, d]) => (
          <div key={t} className="border-t border-accent pt-4">
            <h3 className="text-2xl text-accent">{t}</h3>
            <p className="mt-1 text-sm text-muted">{d}</p>
          </div>
        ))}
      </section>
    </>
  );
}

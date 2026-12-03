import { Link, useParams } from 'react-router-dom';
import { BUSINESS } from '../lib/data';
import { INFO_PAGES } from '../lib/pages';

export function InfoPage() {
  const { slug } = useParams();
  const page = INFO_PAGES.find((p) => p.slug === slug);
  if (!page) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="text-5xl">Page not found</h1>
        <Link to="/" className="btn mt-6">Back to home</Link>
      </section>
    );
  }
  return (
    <section className="mx-auto max-w-3xl px-4 py-12">
      <p className="text-sm text-muted"><Link to="/" className="hover:text-accent">Home</Link> / <span className="text-accent">{page.title}</span></p>
      <h1 className="mt-3 text-5xl">{page.title}</h1>
      <p className="mt-4 text-lg text-muted">{page.intro}</p>
      <div className="mt-10 grid gap-8">
        {page.sections.map((s) => (
          <div key={s.heading} className="border-t border-line pt-6">
            <h2 className="text-3xl text-accent">{s.heading}</h2>
            <div className="mt-3 grid gap-2 leading-relaxed">
              {s.body.map((p, i) => <p key={i}>{p}</p>)}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-12 text-sm text-muted">Questions? WhatsApp us on {BUSINESS.whatsapp.replace(/^234/, '0')}.</p>
    </section>
  );
}

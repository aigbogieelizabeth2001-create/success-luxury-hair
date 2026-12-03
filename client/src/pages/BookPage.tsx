import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { API_BASE, fetchServices } from '../lib/api';
import { BUSINESS, SERVICES, type Service } from '../lib/data';
import { formatNaira } from '../lib/format';

const TIMES = ['10:00', '11:30', '13:00', '14:30', '16:00'];

// Shows a 24-hour time such as 13:30 as 1:30 PM.
function to12h(t: string): string {
  const [h, m] = t.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, '0')} ${suffix}`;
}


// True if the date (YYYY-MM-DD) is a Sunday. We are closed on Sundays.
function isSunday(dateText: string): boolean {
  const [y, m, d] = dateText.split('-').map(Number);
  return !!y && new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 0;
}

export function BookPage() {
  const [params] = useSearchParams();
  const [services, setServices] = useState<Service[]>(SERVICES);
  useEffect(() => { fetchServices().then(setServices).catch(() => { /* keep the built-in list */ }); }, []);
  const initial = services.find((s) => s.id === params.get('service')) ?? services[0];
  const [serviceId, setServiceId] = useState(initial.id);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [done, setDone] = useState<string | null>(null);

  const service = services.find((s) => s.id === serviceId) ?? services[0];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: string[] = [];
    if (!date) errs.push('Choose a date.');
    else if (isSunday(date)) errs.push('We are closed on Sundays. Please choose another day.');
    if (!time) errs.push('Choose a time.');
    if (!name.trim()) errs.push('Enter your full name.');
    if (!/^\+?\d{10,14}$/.test(phone.replace(/\s+/g, ''))) errs.push('Enter a valid phone number.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errs.push('Enter a valid email address.');
    setErrors(errs);
    if (errs.length) return;

    // Save the booking through the backend, which checks the details and the price.
    try {
      const res = await fetch(`${API_BASE}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serviceSlug: service.id, date, time, name: name.trim(), phone: phone.replace(/\s+/g, ''), email: email.trim(), notes }),
      });
      const body = await res.json();
      if (!res.ok) {
        setErrors([body.error ?? 'Could not save your booking. Please try again.']);
        return;
      }
      setDone(`Booking ${body.data.bookingNumber} received for ${service.name} on ${date} at ${time}.`);
    } catch {
      setErrors(['Could not reach the server. Please try again, or WhatsApp us.']);
    }
  };

  const waText = encodeURIComponent(`Hello Success Luxury Hair, I would like to book: ${service.name}${date ? ` on ${date}` : ''}${time ? ` at ${to12h(time)}` : ''}. My name is ${name || '...'}`);

  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <p className="text-xs uppercase tracking-[0.16em] text-accent">Salon sessions</p>
      <h1 className="mt-2 text-5xl md:text-6xl">Book a salon session</h1>
      <p className="mt-3 max-w-xl text-muted">Choose a service, pick a date and time, and pay by transfer. We hold your slot once we confirm payment.</p>

      <ol className="mt-8 flex flex-wrap gap-4 text-sm text-muted" aria-label="Booking steps">
        <li className="font-medium text-ink">1. Choose a service</li>
        <li>2. Pick a date and time</li>
        <li>3. Your details</li>
      </ol>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Services">
          {services.map((s) => {
            const selected = s.id === serviceId;
            return (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setServiceId(s.id)}
                className={`relative flex min-h-[150px] flex-col items-start gap-3 rounded-sm border p-5 text-left transition ${selected ? 'border-accent bg-surface shadow-[inset_0_0_0_1px_#8B6A33]' : 'border-line bg-surface hover:border-accent'}`}
              >
                {selected && <span className="absolute right-4 top-4 text-[11px] font-semibold uppercase tracking-wider text-accent">Selected</span>}
                <strong className="pr-16 text-base font-semibold leading-snug">{s.name}</strong>
                <span className="text-sm text-muted">{s.description}</span>
                <span className="mt-auto font-script text-2xl font-semibold text-accent">{formatNaira(s.priceKobo)}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={submit} noValidate className="panel grid h-fit gap-4" aria-label="Your booking">
          <h2 className="text-3xl text-accent">Your booking</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="date">Date</label><input id="date" type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} />{date && isSunday(date) && <p className="mt-1 text-sm text-[#A4402F]">We are closed on Sundays. Please choose another day.</p>}</div>
            <div><label className="label" htmlFor="time">Time</label>
              <select id="time" className="field" value={time} onChange={(e) => setTime(e.target.value)}>
                <option value="">Choose a time</option>
                {TIMES.map((t) => <option key={t} value={t}>{to12h(t)}</option>)}
              </select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="name">Full name</label><input id="name" className="field" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div><label className="label" htmlFor="phone">Phone</label><input id="phone" type="tel" className="field" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="080 0000 0000" /></div>
          </div>
          <div><label className="label" htmlFor="booking_email">Email (for your confirmation)</label><input id="booking_email" type="email" autoComplete="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div><label className="label" htmlFor="notes">Notes (optional)</label><textarea id="notes" rows={2} className="field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Hair length, preferred style" /></div>

          <div className="flex items-center justify-between border-t border-line pt-4 text-lg">
            <span>Total</span>
            <b className="font-script text-3xl font-semibold text-accent tabular-nums">{formatNaira(service.priceKobo)}</b>
          </div>

          {errors.length > 0 && <p className="text-sm text-[#A4402F]" role="alert">{errors.join(' ')}</p>}
          <button className="btn w-full" type="submit">Request booking</button>
          <p className="text-center text-sm text-muted">You will see our transfer details next. We confirm the booking after we see your transfer.</p>

          {done && (
            <div className="rounded-sm border border-accent bg-surface2 p-4" role="status">
              <p className="font-semibold">{done}</p>
              <p className="mt-2 text-sm">Transfer {formatNaira(service.priceKobo)} to: {BUSINESS.bankName}, {BUSINESS.accountName}, {BUSINESS.accountNumber}.</p>
              <a className="btn-outline mt-3 w-full" href={`https://wa.me/${BUSINESS.whatsapp}?text=${waText}`} target="_blank" rel="noopener noreferrer">Send booking on WhatsApp</a>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}

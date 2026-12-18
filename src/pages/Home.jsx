import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Calendar, ChevronDown, Clock, MapPin } from 'lucide-react';
import Seo from '../components/Seo.jsx';
import { apiRequest } from '../lib/api.js';
import { useSiteContent } from '../lib/useSiteContent.js';
import { useTheme } from '../lib/ThemeContext.jsx';

const SCHEDULE = [
  { idx: '01', time: 'SUN · 09:00', title: 'Traditional Sanctuary Service', note: 'Hymns, Organ & Harbor Kids' },
  { idx: '02', time: 'SUN · 11:00', title: 'Contemporary Acoustic Service', note: 'Worship Band & Fellowship' },
  { idx: '03', time: 'WED · 19:00', title: 'Midweek Prayer & Bible Study', note: 'Main Sanctuary & Home Groups' },
  { idx: '04', time: 'SAT · 08:30', title: 'Community Care & Food Pantry', note: 'Fellowship Hall Outreach' },
];

const FAQS = [
  {
    q: 'What time are Sunday services?',
    a: 'We gather every Sunday at 9:00 AM (Traditional) and 11:00 AM (Contemporary). Both services last about 70 minutes and include Harbor Kids.',
  },
  {
    q: 'What should I wear?',
    a: 'Come as you are. You will see everything from jeans and sweaters to Sunday blazers.',
  },
  {
    q: 'Is there childcare and kids ministry?',
    a: 'Yes. Background-checked volunteers welcome infants through 5th graders at both 9:00 AM and 11:00 AM.',
  },
  {
    q: 'How can I submit a prayer request?',
    a: 'Use the Prayer & Testimony form below or visit our Contact page — our pastoral team prays over every request.',
  },
];

function getNextSundayTarget() {
  const now = new Date();
  const next = new Date(now);
  const daysUntilSunday = (7 - now.getDay()) % 7 || 7;
  next.setDate(now.getDate() + daysUntilSunday);
  next.setHours(9, 0, 0, 0);
  if (next <= now) next.setDate(next.getDate() + 7);
  return next;
}

export default function Home() {
  const { content } = useSiteContent();
  const { style } = useTheme();
  const [posts, setPosts] = useState([]);
  const [openFaq, setOpenFaq] = useState(0);
  const [selectedService, setSelectedService] = useState(0);

  const [formMode, setFormMode] = useState('Prayer Request');
  const [prayerForm, setPrayerForm] = useState({ name: '', email: '', message: '' });
  const [prayerStatus, setPrayerStatus] = useState({ type: '', text: '' });
  const [sendingPrayer, setSendingPrayer] = useState(false);

  const targetDate = useMemo(() => getNextSundayTarget(), []);
  const [countdown, setCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const tick = () => {
      const diff = Math.max(0, targetDate.getTime() - Date.now());
      setCountdown({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [targetDate]);

  useEffect(() => {
    apiRequest('/api/posts?limit=3')
      .then((res) => setPosts(res.posts || []))
      .catch(() => {});
  }, []);

  const handlePrayerSubmit = async (e) => {
    e.preventDefault();
    setSendingPrayer(true);
    setPrayerStatus({ type: '', text: '' });
    try {
      const res = await apiRequest('/api/contact', {
        method: 'POST',
        body: {
          ...prayerForm,
          organization: formMode,
          subject: `${formMode} — Homepage`,
        },
      });
      setPrayerStatus({ type: 'success', text: res.message || 'Received! Thank you.' });
      setPrayerForm({ name: '', email: '', message: '' });
    } catch (err) {
      setPrayerStatus({ type: 'error', text: err.message });
    } finally {
      setSendingPrayer(false);
    }
  };

  const hero = content.hero || {};
  const about = content.about || {};
  const ministries = content.ministries || {};
  const contact = content.contact || {};
  const seo = content.seo || {};

  return (
    <>
      <Seo title={seo.siteTitle} description={seo.siteDescription} />

      {/* ========================================================= */}
      {/* HERO VARIANT 01: WARM EDITORIAL MAGAZINE (Kinfolk/Aesop)  */}
      {/* ========================================================= */}
      {style === 'editorial' && (
        <section className="border-b border-[var(--line)] bg-[var(--bg)] py-16 lg:py-24">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
            <div className="mx-auto max-w-4xl text-center">
              <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[var(--accent)]">
                {hero.eyebrow || 'Sundays 9:00 AM & 11:00 AM · Brookside, NY'}
              </p>
              <h1 className="font-display mt-5 text-5xl font-semibold leading-[1.02] text-[var(--ink)] sm:text-7xl">
                A Place of <span className="italic text-[var(--accent)]">Grace,</span> Truth &amp; Everyday Renewal.
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[var(--ink-2)]">
                {hero.subheadline}
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-4">
                <Link
                  to="/contact"
                  className="btn-style bg-[var(--accent)] px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent-inv)]"
                >
                  Plan Your Visit
                </Link>
                <Link
                  to="/sermons"
                  className="btn-style border border-[var(--line)] bg-[var(--surface)] px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink)]"
                >
                  Read Sermons
                </Link>
              </div>
            </div>

            <div className="card-style mt-14 overflow-hidden border border-[var(--line)]">
              <img
                src={hero.heroImage || '/images/sanctuary-hero.jpg'}
                alt="Sanctuary"
                className="aspect-[21/9] w-full object-cover"
              />
            </div>
          </div>
        </section>
      )}

      {/* ========================================================= */}
      {/* HERO VARIANT 02: LUXURY SANCTUARY (Full-Bleed + Glass)    */}
      {/* ========================================================= */}
      {style === 'luxury' && (
        <section className="relative overflow-hidden bg-[#12100e] text-white">
          <img
            src={hero.heroImage || '/images/sanctuary-hero.jpg'}
            alt="Sanctuary"
            className="absolute inset-0 h-full w-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#12100e]/95 via-[#12100e]/70 to-transparent" />
          <div className="relative mx-auto grid max-w-[1440px] items-end gap-12 px-4 py-20 sm:px-8 lg:grid-cols-12 lg:py-28">
            <div className="lg:col-span-7">
              <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#d49b54]">
                The Heroes Faith Gospel Church Inc
              </p>
              <h1 className="font-display mt-4 text-5xl font-medium leading-[1.03] text-white sm:text-7xl">
                Quiet Beauty, <span className="italic text-[#d49b54]">Sacred</span> Community.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-stone-300">{hero.subheadline}</p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  to="/contact"
                  className="btn-style bg-[#b47b38] px-8 py-3.5 text-xs font-semibold uppercase tracking-widest text-white"
                >
                  Plan Your Visit
                </Link>
                <Link
                  to="/events"
                  className="btn-style border border-white/30 bg-white/10 px-8 py-3.5 text-xs font-semibold uppercase tracking-widest text-white backdrop-blur-md"
                >
                  Upcoming Events
                </Link>
              </div>
            </div>

            <div className="card-style border border-white/20 bg-white/10 p-7 backdrop-blur-xl lg:col-span-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#d49b54]">
                NEXT SUNDAY GATHERING
              </p>
              <p className="mt-2 font-display text-3xl text-white">9:00 AM &amp; 11:00 AM</p>
              <p className="mt-2 text-xs text-stone-300">{contact.address || '420 Harborview Ave, Brookside, NY'}</p>
              <div className="mt-6 grid grid-cols-4 gap-2 border-t border-white/15 pt-5 text-center">
                {[
                  { val: countdown.days, label: 'DAYS' },
                  { val: countdown.hours, label: 'HRS' },
                  { val: countdown.minutes, label: 'MIN' },
                  { val: countdown.seconds, label: 'SEC' },
                ].map((c) => (
                  <div key={c.label}>
                    <span className="font-mono text-2xl font-bold text-white">{String(c.val).padStart(2, '0')}</span>
                    <span className="block font-mono text-[9px] text-stone-300">{c.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ========================================================= */}
      {/* HERO VARIANT 03: MODERN COMMUNITY (Cobalt Split + Tabs)   */}
      {/* ========================================================= */}
      {style === 'community' && (
        <section className="border-b border-[var(--line)] bg-[var(--bg)] py-14 lg:py-20">
          <div className="mx-auto grid max-w-[1440px] items-center gap-12 px-4 sm:px-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full bg-blue-600/10 px-3.5 py-1 font-mono text-[11px] font-semibold text-[#1e3a8a] dark:bg-sky-400/10 dark:text-sky-300">
                ● Sundays 9:00 AM &amp; 11:00 AM
              </span>
              <h1 className="font-display mt-5 text-4xl font-extrabold text-[var(--ink)] sm:text-6xl">
                Faith That Moves <span className="text-sky-600 dark:text-sky-400">Together.</span>
              </h1>
              <p className="mt-5 text-base leading-relaxed text-[var(--ink-2)]">{hero.subheadline}</p>

              <div className="card-style mt-7 border border-[var(--line)] bg-[var(--surface)] p-4">
                <div className="grid grid-cols-2 gap-2">
                  {['9:00 AM Traditional', '11:00 AM Contemporary'].map((label, i) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setSelectedService(i)}
                      className={`btn-style py-2 text-xs font-bold transition ${
                        selectedService === i
                          ? 'bg-[var(--accent)] text-[var(--accent-inv)]'
                          : 'bg-[var(--raise)] text-[var(--ink-2)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-xs text-[var(--ink-2)]">
                  {selectedService === 0
                    ? 'Classic hymns, organ, choral worship, and full Harbor Kids classes.'
                    : 'Modern acoustic worship band, biblical teaching, and courtyard coffee.'}
                </p>
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to="/contact"
                  className="btn-style bg-[var(--accent)] px-6 py-3 text-xs font-bold text-[var(--accent-inv)]"
                >
                  Plan Your Visit →
                </Link>
                <Link
                  to="/ministries"
                  className="btn-style border border-[var(--line)] bg-[var(--surface)] px-6 py-3 text-xs font-bold text-[var(--ink)]"
                >
                  Explore Ministries
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="card-style overflow-hidden border border-[var(--line)] bg-[var(--surface)]">
                <img
                  src={hero.heroImage || '/images/sanctuary-hero.jpg'}
                  alt="Sanctuary"
                  className="aspect-[16/11] w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ========================================================= */}
      {/* HERO VARIANT 04 (DEFAULT): MODERN SWISS EDITORIAL         */}
      {/* ========================================================= */}
      {style === 'swiss' && (
        <section className="border-b border-[var(--line)] bg-[var(--bg)]">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
            <div className="grid gap-8 border-b border-[var(--line)] py-12 lg:grid-cols-12 lg:py-20">
              <div className="lg:col-span-8">
                <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
                  <span>01</span>
                  <span className="h-px w-8 bg-[var(--accent)]" />
                  <span>{hero.eyebrow || 'Sundays 09:00 & 11:00 · Brookside, NY'}</span>
                </div>

                <h1 className="font-display mt-6 text-5xl font-black uppercase text-[var(--ink)] sm:text-7xl xl:text-[88px]">
                  Anchored in <span className="text-[var(--accent)]">Unshakable</span> Hope.
                </h1>
              </div>

              <div className="flex flex-col justify-between gap-6 border-t border-[var(--line)] pt-6 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                <p className="text-sm leading-relaxed text-[var(--ink-2)] sm:text-base">{hero.subheadline}</p>
                <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col xl:flex-row">
                  <Link
                    to="/contact"
                    className="btn-style inline-flex items-center justify-between gap-3 bg-[var(--accent)] px-6 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-inv)] transition hover:opacity-90"
                  >
                    <span>Plan Your Visit</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/sermons"
                    className="btn-style inline-flex items-center justify-between gap-3 border border-[var(--line)] bg-[var(--surface)] px-6 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink)] transition hover:border-[var(--accent)]"
                  >
                    <span>Sermons</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>

            <div className="card-style grid overflow-hidden border border-[var(--line)] lg:grid-cols-12">
              <div className="relative aspect-[16/9] overflow-hidden bg-[var(--raise)] lg:col-span-8 lg:aspect-[16/8]">
                <img
                  src={hero.heroImage || '/images/sanctuary-hero.jpg'}
                  alt="Sanctuary interior"
                  className="h-full w-full object-cover contrast-[1.04]"
                />
              </div>

              <div className="flex flex-col justify-between border-t border-[var(--line)] bg-[var(--surface)] lg:col-span-4 lg:border-l lg:border-t-0">
                <div className="p-6 sm:p-8">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--accent)]">
                    NEXT SUNDAY GATHERING
                  </span>
                  <p className="mt-2 text-lg font-bold tracking-tight text-[var(--ink)]">
                    {targetDate.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })} ·
                    09:00 AM
                  </p>
                  <p className="mt-1 font-mono text-xs text-[var(--ink-2)]">
                    {contact.address || '420 Harborview Avenue, Brookside, NY'}
                  </p>
                </div>

                <div className="grid grid-cols-4 divide-x divide-[var(--line)] border-t border-[var(--line)] bg-[var(--raise)]">
                  {[
                    { val: countdown.days, label: 'DAYS' },
                    { val: countdown.hours, label: 'HRS' },
                    { val: countdown.minutes, label: 'MIN' },
                    { val: countdown.seconds, label: 'SEC' },
                  ].map((c) => (
                    <div key={c.label} className="py-4 text-center">
                      <span className="font-mono text-2xl font-bold tracking-tighter text-[var(--ink)] sm:text-3xl">
                        {String(c.val).padStart(2, '0')}
                      </span>
                      <span className="mt-1 block font-mono text-[9px] tracking-[0.2em] text-[var(--ink-2)]">
                        {c.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 02 / PASTOR WELCOME & WEEKLY SCHEDULE */}
      <section className="border-b border-[var(--line)] bg-[var(--bg)]">
        <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-8 lg:py-24">
          <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
            <span>02</span>
            <span className="h-px w-8 bg-[var(--accent)]" />
            <span>Welcome &amp; Weekly Rhythm</span>
          </div>

          <div className="mt-10 grid gap-12 lg:grid-cols-12">
            <div className="card-style grid gap-6 border border-[var(--line)] bg-[var(--surface)] p-6 sm:grid-cols-12 lg:col-span-6">
              <div className="sm:col-span-5">
                <img
                  src={about.pastorImage || '/images/pastor-portrait.jpg'}
                  alt={about.pastorName || 'Lead Pastor'}
                  className="card-style aspect-[3/4] w-full object-cover contrast-[1.04]"
                />
              </div>
              <div className="flex flex-col justify-between sm:col-span-7">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--ink-2)]">
                    {about.pastorTitle || 'Lead Pastor'}
                  </p>
                  <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-[var(--ink)]">
                    {about.welcomeHeading}
                  </h2>
                  <p className="mt-4 border-l-2 border-[var(--accent)] pl-4 text-sm leading-relaxed text-[var(--ink-2)]">
                    “{about.welcomeQuote}”
                  </p>
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-[var(--line)] pt-4">
                  <span className="font-mono text-xs font-semibold text-[var(--ink)]">{about.pastorName}</span>
                  <Link
                    to="/about"
                    className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-[var(--accent)] hover:underline"
                  >
                    Our Story <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between lg:col-span-6">
              <div className="flex items-end justify-between border-b border-[var(--line)] pb-4">
                <h2 className="font-display text-3xl font-extrabold text-[var(--ink)] sm:text-4xl">
                  Weekly Schedule
                </h2>
                <Link
                  to="/events"
                  className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)] hover:underline"
                >
                  All Events →
                </Link>
              </div>

              <div className="divide-y divide-[var(--line)] border-b border-[var(--line)]">
                {SCHEDULE.map((row) => (
                  <div
                    key={row.idx}
                    className="grid grid-cols-12 items-center gap-4 py-5 transition hover:bg-[var(--raise)]/60"
                  >
                    <span className="col-span-2 font-mono text-xs text-[var(--accent)]">{row.idx}</span>
                    <div className="col-span-6">
                      <p className="text-sm font-bold text-[var(--ink)]">{row.title}</p>
                      <p className="text-xs text-[var(--ink-2)]">{row.note}</p>
                    </div>
                    <span className="col-span-4 text-right font-mono text-xs uppercase text-[var(--ink)]">
                      {row.time}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 03 / MINISTRIES — DISTINCT LAYOUT PER STYLE */}
      <section className="border-b border-[var(--line)] bg-[var(--raise)]">
        <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-8 lg:py-24">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
                <span>03</span>
                <span className="h-px w-8 bg-[var(--accent)]" />
                <span>Life Together</span>
              </div>
              <h2 className="font-display mt-4 text-4xl font-extrabold text-[var(--ink)] sm:text-5xl">
                Ministries &amp; Outreach
              </h2>
            </div>
            <Link
              to="/ministries"
              className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--accent)] hover:underline"
            >
              View All Ministries →
            </Link>
          </div>

          {style === 'editorial' ? (
            /* Editorial Horizontal List Pattern */
            <div className="mt-10 divide-y divide-[var(--line)] border-y border-[var(--line)]">
              {(ministries.items || []).map((item, idx) => (
                <div key={item.title} className="grid items-center gap-6 py-8 md:grid-cols-12">
                  <span className="font-mono text-sm text-[var(--accent)] md:col-span-1">0{idx + 1}</span>
                  <h3 className="font-display text-2xl font-semibold text-[var(--ink)] md:col-span-4">{item.title}</h3>
                  <p className="text-sm text-[var(--ink-2)] md:col-span-5">{item.description}</p>
                  <span className="font-mono text-xs uppercase text-[var(--ink-2)] md:col-span-2 md:text-right">
                    {item.schedule}
                  </span>
                </div>
              ))}
            </div>
          ) : style === 'community' ? (
            /* Community 2x2 Photo Card Pattern */
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {(ministries.items || []).map((item, idx) => (
                <div
                  key={item.title}
                  className="card-style flex flex-col overflow-hidden border border-[var(--line)] bg-[var(--surface)] sm:flex-row"
                >
                  <img
                    src={item.image || '/images/community-worship.jpg'}
                    alt={item.title}
                    className="h-44 w-full object-cover sm:h-auto sm:w-44"
                  />
                  <div className="p-6">
                    <span className="font-mono text-[10px] uppercase text-[var(--accent)]">
                      0{idx + 1} · {item.schedule}
                    </span>
                    <h3 className="mt-1 text-lg font-bold text-[var(--ink)]">{item.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--ink-2)]">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Swiss & Luxury 4-Column Architectural Grid */
            <div className="card-style mt-10 grid gap-px overflow-hidden border border-[var(--line)] bg-[var(--line)] sm:grid-cols-2 lg:grid-cols-4">
              {(ministries.items || []).map((item, idx) => (
                <div
                  key={item.title}
                  className="flex flex-col justify-between bg-[var(--surface)] p-7 transition hover:bg-[var(--bg)]"
                >
                  <div>
                    <div className="flex items-center justify-between border-b border-[var(--line)] pb-4">
                      <span className="font-mono text-lg font-bold text-[var(--accent)]">0{idx + 1}</span>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-2)]">
                        {item.schedule}
                      </span>
                    </div>
                    <h3 className="mt-6 text-lg font-bold tracking-tight text-[var(--ink)]">{item.title}</h3>
                    <p className="mt-2.5 text-xs leading-relaxed text-[var(--ink-2)]">{item.description}</p>
                  </div>
                  <Link
                    to="/contact"
                    className="mt-8 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--ink)] hover:text-[var(--accent)]"
                  >
                    Get Involved <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 04 / SERMONS & NEWSROOM */}
      {posts.length > 0 && (
        <section className="border-b border-[var(--line)] bg-[var(--bg)]">
          <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-8 lg:py-24">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
                  <span>04</span>
                  <span className="h-px w-8 bg-[var(--accent)]" />
                  <span>Teaching &amp; News</span>
                </div>
                <h2 className="font-display mt-4 text-4xl font-extrabold text-[var(--ink)] sm:text-5xl">
                  Latest Sermons
                </h2>
              </div>
              <Link
                to="/sermons"
                className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--accent)] hover:underline"
              >
                Full Archive →
              </Link>
            </div>

            <div className="mt-10 grid gap-8 md:grid-cols-3">
              {posts.map((post) => (
                <Link
                  key={post.slug}
                  to={`/sermons/${post.slug}`}
                  className="card-style group flex flex-col overflow-hidden border border-[var(--line)] bg-[var(--surface)] transition hover:border-[var(--accent)]"
                >
                  <div className="aspect-[16/10] overflow-hidden border-b border-[var(--line)] bg-[var(--raise)]">
                    <img
                      src={post.cover_image || '/images/sanctuary-hero.jpg'}
                      alt={post.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--accent)]">
                      <span>{post.category}</span>
                      {post.published_at && (
                        <span className="text-[var(--ink-2)]">
                          {new Date(post.published_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-3 text-base font-bold leading-snug text-[var(--ink)] group-hover:text-[var(--accent)]">
                      {post.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-[var(--ink-2)]">
                      {post.excerpt}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 05 / PRAYER REQUEST & VISITOR FAQ SPLIT */}
      <section className="bg-[var(--bg)]">
        <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-8 lg:py-24">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="card-style border border-[var(--line)] bg-[var(--surface)] p-7 sm:p-10 lg:col-span-6">
              <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
                <span>05</span>
                <span className="h-px w-8 bg-[var(--accent)]" />
                <span>Pastoral Care</span>
              </div>
              <h2 className="font-display mt-4 text-3xl font-extrabold text-[var(--ink)] sm:text-4xl">
                Prayer &amp; Testimonies
              </h2>

              <div className="mt-6 grid grid-cols-2 border border-[var(--line)] bg-[var(--raise)]">
                {['Prayer Request', 'Testimony'].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setFormMode(mode)}
                    className={`py-2.5 font-mono text-[11px] uppercase tracking-wider transition ${
                      formMode === mode
                        ? 'bg-[var(--accent)] font-semibold text-[var(--accent-inv)]'
                        : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              <form onSubmit={handlePrayerSubmit} className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <input
                    required
                    placeholder="Name *"
                    value={prayerForm.name}
                    onChange={(e) => setPrayerForm({ ...prayerForm, name: e.target.value })}
                    className="border border-[var(--line)] bg-[var(--bg)] px-4 py-3 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Email *"
                    value={prayerForm.email}
                    onChange={(e) => setPrayerForm({ ...prayerForm, email: e.target.value })}
                    className="border border-[var(--line)] bg-[var(--bg)] px-4 py-3 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <textarea
                  required
                  minLength={10}
                  rows={4}
                  placeholder={`Share your ${formMode.toLowerCase()}...`}
                  value={prayerForm.message}
                  onChange={(e) => setPrayerForm({ ...prayerForm, message: e.target.value })}
                  className="w-full border border-[var(--line)] bg-[var(--bg)] px-4 py-3 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                />
                {prayerStatus.text && (
                  <p className="border border-[var(--line)] bg-[var(--raise)] px-4 py-2.5 text-xs text-[var(--ink)]">
                    {prayerStatus.text}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={sendingPrayer}
                  className="btn-style w-full bg-[var(--accent)] py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent-inv)] transition hover:opacity-90 disabled:opacity-50"
                >
                  {sendingPrayer ? 'Submitting...' : `Submit ${formMode}`}
                </button>
              </form>
            </div>

            <div className="flex flex-col justify-center lg:col-span-6">
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]">
                VISITOR GUIDE
              </span>
              <h2 className="font-display mt-3 text-3xl font-extrabold text-[var(--ink)] sm:text-4xl">
                Before You Come
              </h2>
              <div className="mt-8 divide-y divide-[var(--line)] border-y border-[var(--line)]">
                {FAQS.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={faq.q} className="py-4">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                        className="flex w-full items-center justify-between gap-4 text-left text-sm font-bold text-[var(--ink)]"
                      >
                        <span>
                          <span className="mr-3 font-mono text-xs text-[var(--accent)]">0{idx + 1}</span>
                          {faq.q}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[var(--accent)] transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="mt-3 pl-7 text-sm leading-relaxed text-[var(--ink-2)]">{faq.a}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

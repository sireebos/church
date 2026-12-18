import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { useSiteContent } from '../lib/useSiteContent.js';

export default function Footer() {
  const { content } = useSiteContent();
  const contact = content.contact || {};
  const header = content.header || {};

  return (
    <footer className="border-t border-[var(--line)] bg-[var(--raise)]">
      <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-8">
        <div className="grid gap-10 border-b border-[var(--line)] pb-12 md:grid-cols-12">
          <div className="md:col-span-6">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--accent)]">
              SANCTUARY &amp; OFFICE
            </span>
            <h3 className="font-display mt-3 text-3xl font-extrabold uppercase text-[var(--ink)] sm:text-4xl">
              {header.brandName || 'The Heroes Faith Gospel Church Inc'}
            </h3>
            <p className="mt-4 font-mono text-xs text-[var(--ink-2)]">
              {contact.address || '420 Harborview Avenue, Brookside, NY 10510'}
            </p>
            <p className="mt-1 font-mono text-xs text-[var(--ink-2)]">
              {contact.sundayTimes || 'Sundays 9:00 AM & 11:00 AM'} · {contact.email || 'hello@heroesfaithgospel.org'}
            </p>
          </div>

          <div className="md:col-span-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--ink-2)]">Directory</p>
            <ul className="mt-4 space-y-2.5 font-mono text-xs uppercase tracking-wider text-[var(--ink)]">
              <li><Link to="/about" className="hover:text-[var(--accent)]">01 / Our Story</Link></li>
              <li><Link to="/ministries" className="hover:text-[var(--accent)]">02 / Ministries</Link></li>
              <li><Link to="/events" className="hover:text-[var(--accent)]">03 / Events</Link></li>
              <li><Link to="/sermons" className="hover:text-[var(--accent)]">04 / Sermons</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--ink-2)]">Connect</p>
            <ul className="mt-4 space-y-2.5 font-mono text-xs uppercase tracking-wider text-[var(--ink)]">
              <li><Link to="/contact" className="hover:text-[var(--accent)]">Plan a Visit</Link></li>
              <li><Link to="/contact" className="hover:text-[var(--accent)]">Prayer Request</Link></li>
              <li><Link to="/admin/login" className="hover:text-[var(--accent)]">Staff CMS</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-2)]">
            © {new Date().getFullYear()} {header.brandName || 'The Heroes Faith Gospel Church Inc'}
          </p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="btn-style inline-flex items-center gap-1.5 border border-[var(--line)] bg-[var(--surface)] px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            Back to Top <ArrowUp className="h-3 w-3" />
          </button>
        </div>
      </div>
    </footer>
  );
}

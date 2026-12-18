import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import ThemeToggle from './ThemeToggle.jsx';
import { useSiteContent } from '../lib/useSiteContent.js';

const NAV_ITEMS = [
  { to: '/', label: 'Index', end: true },
  { to: '/about', label: 'Story' },
  { to: '/ministries', label: 'Ministries' },
  { to: '/events', label: 'Events' },
  { to: '/sermons', label: 'Sermons' },
  { to: '/contact', label: 'Visit' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { content } = useSiteContent();
  const header = content.header || {};

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--bg)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-8">
        {/* Left: Brand Mark */}
        <Link to="/" className="flex items-center gap-3" onClick={() => setOpen(false)}>
          <span className="btn-style flex h-7 w-7 shrink-0 items-center justify-center bg-[var(--accent)] text-[var(--accent-inv)]">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.6">
              <path d="M12 4v16M7 9.5h10" strokeLinecap="square" />
            </svg>
          </span>
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink)]">
            {header.brandName || 'The Heroes Faith Gospel Church Inc'}
          </span>
        </Link>

        {/* Center/Right: Architectural Nav */}
        <div className="hidden items-center gap-6 lg:flex">
          <nav className="flex items-center gap-5">
            {NAV_ITEMS.map((item, idx) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `font-mono text-[11px] uppercase tracking-[0.16em] transition ${
                    isActive
                      ? 'text-[var(--accent)] underline decoration-2 underline-offset-8'
                      : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
                  }`
                }
              >
                <span className="mr-1 opacity-45">0{idx + 1}</span>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="h-5 w-px bg-[var(--line)]" />

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              to="/contact"
              className="btn-style bg-[var(--accent)] px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent-inv)] transition hover:opacity-90"
            >
              Plan Visit
            </Link>
          </div>
        </div>

        {/* Mobile */}
        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
            className="inline-flex h-9 w-9 items-center justify-center border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-[var(--line)] bg-[var(--bg)] px-4 py-4 lg:hidden">
          <nav className="flex flex-col divide-y divide-[var(--line)]">
            {NAV_ITEMS.map((item, idx) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `py-3 font-mono text-xs uppercase tracking-[0.16em] ${
                    isActive ? 'font-semibold text-[var(--accent)]' : 'text-[var(--ink-2)]'
                  }`
                }
              >
                0{idx + 1} — {item.label}
              </NavLink>
            ))}
            <Link
              to="/contact"
              onClick={() => setOpen(false)}
              className="mt-3 bg-[var(--accent)] py-3 text-center font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-inv)]"
            >
              Plan Your Visit
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}

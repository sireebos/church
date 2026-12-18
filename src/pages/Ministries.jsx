import { Link } from 'react-router-dom';
import { ArrowUpRight, Calendar } from 'lucide-react';
import Seo from '../components/Seo.jsx';
import { useSiteContent } from '../lib/useSiteContent.js';

export default function Ministries() {
  const { content } = useSiteContent();
  const ministries = content.ministries || {};

  return (
    <>
      <Seo
        title="Ministries — The Heroes Faith Gospel Church Inc"
        description="Explore Harbor Kids, Anchored Youth, Community Care & Pantry, and midweek Home Groups."
      />

      <section className="border-b border-[var(--line)] py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-2)]">Life Together</p>
          <h1 className="font-display mt-2 text-4xl font-black uppercase sm:text-6xl text-[var(--ink)] sm:text-6xl">
            Ministries &amp; Small Groups
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[var(--ink-2)] sm:text-base">{ministries.subheading}</p>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          {(ministries.items || []).map((item, idx) => (
            <div
              key={item.title}
              className="flex flex-col overflow-hidden  border border-[var(--line)] bg-[var(--surface)] transition hover:border-[var(--line-hover)]"
            >
              <img
                src={item.image || '/images/community-worship.jpg'}
                alt={item.title}
                className="h-52 w-full border-b border-[var(--line)] object-cover"
              />
              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--ink-2)]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3 w-3" />
                    {item.schedule}
                  </span>
                  <span>0{idx + 1}</span>
                </div>
                <h2 className="mt-2 text-lg font-semibold text-[var(--ink)]">{item.title}</h2>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-[var(--ink-2)]">{item.description}</p>
                <Link
                  to="/contact"
                  className="mt-5 inline-flex items-center gap-1 text-xs font-medium text-[var(--ink)] hover:underline"
                >
                  Get Involved <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

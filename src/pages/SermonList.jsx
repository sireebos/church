import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Search } from 'lucide-react';
import Seo from '../components/Seo.jsx';
import { apiRequest } from '../lib/api.js';

const CATEGORIES = ['All', 'Sermon Notes', 'Devotional', 'Church News', 'Events', 'Missions'];

export default function SermonList() {
  const [posts, setPosts] = useState([]);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== 'All') params.set('category', category);
    if (search.trim()) params.set('search', search.trim());

    apiRequest(`/api/posts?${params.toString()}`)
      .then((res) => {
        if (active) setPosts(res.posts || []);
      })
      .catch(() => {
        if (active) setPosts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [category, search]);

  return (
    <>
      <Seo
        title="Sermons & News — The Heroes Faith Gospel Church Inc"
        description="Read weekly sermon notes, devotionals, upcoming events, and church announcements."
      />

      <section className="border-b border-[var(--line)] py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-2)]">Newsroom</p>
          <h1 className="font-display mt-2 text-4xl font-black uppercase sm:text-6xl text-[var(--ink)] sm:text-6xl">
            Sermons, Devotionals &amp; News
          </h1>

          <div className="mt-8 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={` px-3 py-1.5 text-xs font-medium transition ${
                    category === cat
                      ? 'bg-[var(--accent)] text-[var(--accent-inv)]'
                      : 'border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:text-[var(--ink)]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-2)]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
                className="w-full  border border-[var(--line)] bg-[var(--surface)] py-1.5 pl-8 pr-3 text-xs text-[var(--ink)] placeholder:text-[var(--ink-2)] outline-none focus:border-[var(--ink)]"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6">
        {loading ? (
          <div className="grid gap-6 md:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-72 animate-pulse  bg-[var(--raise)]" />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className=" border border-[var(--line)] bg-[var(--surface)] p-12 text-center">
            <p className="text-sm font-semibold text-[var(--ink)]">No posts found.</p>
            <p className="mt-1 text-xs text-[var(--ink-2)]">Try selecting another category or clearing your search.</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {posts.map((post) => (
              <Link
                key={post.slug}
                to={`/sermons/${post.slug}`}
                className="group flex flex-col overflow-hidden  border border-[var(--line)] bg-[var(--surface)] transition hover:border-[var(--line-hover)]"
              >
                <div className="aspect-[16/10] overflow-hidden border-b border-[var(--line)] bg-[var(--raise)]">
                  <img
                    src={post.cover_image || '/images/sanctuary-hero.jpg'}
                    alt={post.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--ink-2)]">
                    <span>{post.category}</span>
                    {post.published_at && <span>{new Date(post.published_at).toLocaleDateString()}</span>}
                  </div>
                  <h2 className="mt-2 text-sm font-semibold leading-snug text-[var(--ink)]">{post.title}</h2>
                  <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-[var(--ink-2)]">
                    {post.excerpt}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-[var(--line)] pt-3 text-[11px] text-[var(--ink-2)]">
                    <span>{post.author_name}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[var(--ink)]" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

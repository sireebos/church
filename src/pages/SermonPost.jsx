import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Check, Clock, Share2, User } from 'lucide-react';
import Seo from '../components/Seo.jsx';
import { apiRequest } from '../lib/api.js';

export default function SermonPost() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest(`/api/posts/${slug}`)
      .then((res) => {
        if (active) setPost(res.post);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Post not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20">
        <div className="h-80 animate-pulse  bg-[var(--raise)]" />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold text-[var(--ink)]">Post not found</h1>
        <p className="mt-2 text-xs text-[var(--ink-2)]">{error}</p>
        <Link
          to="/sermons"
          className="mt-6 inline-flex items-center gap-1.5  bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-inv)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Sermons
        </Link>
      </div>
    );
  }

  const paragraphs = String(post.content || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const wordCount = String(post.content || '').trim().split(/\s+/).filter(Boolean).length;
  const readMinutes = Math.max(1, Math.ceil(wordCount / 180));

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <>
      <Seo
        title={post.seo_title || `${post.title} — The Heroes Faith Gospel Church Inc`}
        description={post.seo_description || post.excerpt}
      />

      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="flex items-center justify-between">
          <Link
            to="/sermons"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-2)] hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Sermons
          </Link>

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5  border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--line-hover)]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Share2 className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Share'}
          </button>
        </div>

        <header className="mt-8 border-b border-[var(--line)] pb-6">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-2)]">
            {post.category}
          </span>
          <h1 className="font-display mt-2 text-4xl font-black uppercase sm:text-6xl text-[var(--ink)] sm:text-4xl">
            {post.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-5 text-xs text-[var(--ink-2)]">
            <span className="inline-flex items-center gap-1.5">
              <User className="h-3.5 w-3.5" />
              {post.author_name}
            </span>
            {post.published_at && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                {new Date(post.published_at).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              {readMinutes} min read
            </span>
          </div>
        </header>

        {post.cover_image && (
          <div className="mt-8 overflow-hidden  border border-[var(--line)]">
            <img src={post.cover_image} alt={post.title} className="max-h-[400px] w-full object-cover" />
          </div>
        )}

        <div className="mt-8 space-y-5 text-sm leading-relaxed text-[var(--ink)] sm:text-base">
          {paragraphs.map((para, i) => (
            <p key={i} className="whitespace-pre-line">
              {para}
            </p>
          ))}
        </div>
      </article>
    </>
  );
}

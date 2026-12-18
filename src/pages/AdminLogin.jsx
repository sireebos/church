import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import Seo from '../components/Seo.jsx';
import { apiRequest } from '../lib/api.js';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await apiRequest('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      navigate('/admin');
    } catch (err) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Seo title="Staff Portal — The Heroes Faith Gospel Church Inc" />
      <div className="mx-auto flex min-h-[70vh] max-w-sm items-center px-4 py-16">
        <div className="w-full  border border-[var(--line)] bg-[var(--surface)] p-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center  bg-[var(--accent)] text-[var(--accent-inv)]">
              <Lock className="h-4 w-4" />
            </span>
            <div>
              <h1 className="text-sm font-semibold text-[var(--ink)]">Staff CMS Portal</h1>
              <p className="text-[11px] text-[var(--ink-2)]">Authorized staff &amp; elders only</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-3">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--ink-2)]">
                Email
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@heroesfaithgospel.org"
                className="mt-1 w-full  border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--ink-2)]">
                Password
              </label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full  border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
              />
            </div>

            {error && (
              <p className=" border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full  bg-[var(--accent)] py-2.5 text-xs font-medium text-[var(--accent-inv)] transition hover:opacity-85 disabled:opacity-50"
            >
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}

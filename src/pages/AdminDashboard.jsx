import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, FileText, Globe, LogOut, Mail, Plus, Shield, Trash2 } from 'lucide-react';
import Seo from '../components/Seo.jsx';
import { apiRequest } from '../lib/api.js';
import { useSiteContent } from '../lib/useSiteContent.js';

const EMPTY_POST = {
  title: '',
  slug: '',
  category: 'Sermon Notes',
  author_name: 'Pastor Daniel Whitfield',
  excerpt: '',
  content: '',
  cover_image: '/images/sanctuary-hero.jpg',
  status: 'published',
  featured: false,
};

const EMPTY_EVENT = {
  title: '',
  event_date: '',
  location: 'Main Sanctuary',
  category: 'Community',
  capacity: 100,
  description: '',
  image: '/images/sanctuary-hero.jpg',
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { content, refreshContent } = useSiteContent();

  const [admin, setAdmin] = useState(null);
  const [tab, setTab] = useState('posts');
  const [posts, setPosts] = useState([]);
  const [messages, setMessages] = useState([]);
  const [events, setEvents] = useState([]);
  const [rsvps, setRsvps] = useState([]);
  const [stats, setStats] = useState({});
  const [auditLogs, setAuditLogs] = useState([]);

  const [editingPost, setEditingPost] = useState(null);
  const [postForm, setPostForm] = useState(EMPTY_POST);
  const [eventForm, setEventForm] = useState(EMPTY_EVENT);
  const [heroForm, setHeroForm] = useState(content.hero || {});
  const [contactForm, setContactForm] = useState(content.contact || {});
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [statusMsg, setStatusMsg] = useState('');

  const loadAll = async () => {
    try {
      const me = await apiRequest('/api/auth/me');
      setAdmin(me.admin);
      const [pRes, mRes, sRes, eRes] = await Promise.all([
        apiRequest('/api/posts/admin/all'),
        apiRequest('/api/admin/messages'),
        apiRequest('/api/admin/stats'),
        apiRequest('/api/admin/events'),
      ]);
      setPosts(pRes.posts || []);
      setMessages(mRes.messages || []);
      setStats(sRes.stats || {});
      setAuditLogs(sRes.auditLogs || []);
      setEvents(eRes.events || []);
      setRsvps(eRes.rsvps || []);
    } catch {
      navigate('/admin/login');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    setHeroForm(content.hero || {});
    setContactForm(content.contact || {});
  }, [content]);

  const handleLogout = async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' });
    navigate('/admin/login');
  };

  const handleSavePost = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    try {
      if (editingPost) {
        await apiRequest(`/api/posts/admin/${editingPost}`, { method: 'PUT', body: postForm });
        setStatusMsg('Post updated.');
      } else {
        await apiRequest('/api/posts/admin', { method: 'POST', body: postForm });
        setStatusMsg('Post created.');
      }
      setEditingPost(null);
      setPostForm(EMPTY_POST);
      await loadAll();
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleDeletePost = async (id) => {
    if (!window.confirm('Delete this post permanently?')) return;
    await apiRequest(`/api/posts/admin/${id}`, { method: 'DELETE' });
    await loadAll();
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await apiRequest('/api/upload', { method: 'POST', body: fd, isFormData: true });
      setPostForm((prev) => ({ ...prev, cover_image: res.url }));
      setStatusMsg('Image uploaded.');
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    try {
      await apiRequest('/api/admin/events', { method: 'POST', body: eventForm });
      setEventForm(EMPTY_EVENT);
      setStatusMsg('Event created.');
      await loadAll();
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleDeleteEvent = async (id) => {
    if (!window.confirm('Delete this event and its RSVPs?')) return;
    await apiRequest(`/api/admin/events/${id}`, { method: 'DELETE' });
    await loadAll();
  };

  const handleSaveContent = async (section, data) => {
    setStatusMsg('');
    try {
      await apiRequest(`/api/admin/content/${section}`, { method: 'PUT', body: { data } });
      await refreshContent();
      setStatusMsg(`Updated ${section} content.`);
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleMessageStatus = async (id, status) => {
    await apiRequest(`/api/admin/messages/${id}`, { method: 'PATCH', body: { status } });
    await loadAll();
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/api/auth/password', { method: 'PUT', body: pwForm });
      setStatusMsg(res.message);
      setPwForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  if (!admin) return null;

  return (
    <>
      <Seo title="Admin Dashboard — The Heroes Faith Gospel Church Inc" />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-6 dark:border-slate-800">
          <div>
            <h1 className="font-serif text-4xl font-semibold text-stone-900 dark:text-white">
              The Heroes Faith Gospel Church Inc CMS
            </h1>
            <p className="text-xs text-stone-500">Signed in as {admin.name} ({admin.email})</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-full border border-stone-300 px-5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-slate-700 dark:text-stone-200"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs uppercase tracking-wider text-stone-500">Published Posts</p>
            <p className="mt-1 font-serif text-3xl font-semibold">{stats.publishedPosts ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs uppercase tracking-wider text-stone-500">Upcoming Events</p>
            <p className="mt-1 font-serif text-3xl font-semibold">{events.length}</p>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs uppercase tracking-wider text-stone-500">Unread Prayer &amp; Inbox</p>
            <p className="mt-1 font-serif text-3xl font-semibold text-[#b85d43]">{stats.unreadMessages ?? 0}</p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-2">
          {[
            { id: 'posts', label: 'Sermons & News', icon: FileText },
            { id: 'events', label: 'Events & RSVPs', icon: Calendar },
            { id: 'messages', label: 'Prayer & Inbox', icon: Mail },
            { id: 'content', label: 'Site Content', icon: Globe },
            { id: 'security', label: 'Security & Audit', icon: Shield },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold ${
                  tab === t.id
                    ? 'bg-[#102038] text-white dark:bg-[#b85d43] dark:text-slate-950'
                    : 'border border-stone-300 bg-white text-stone-700 dark:border-slate-700 dark:bg-slate-900 dark:text-stone-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {statusMsg && (
          <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
            {statusMsg}
          </div>
        )}

        {tab === 'posts' && (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSavePost}
              className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5"
            >
              <h2 className="flex items-center gap-2 font-serif text-xl font-semibold">
                <Plus className="h-5 w-5 text-[#b85d43]" />
                {editingPost ? 'Edit Post' : 'New Sermon / Announcement'}
              </h2>
              <input
                required
                placeholder="Title"
                value={postForm.title}
                onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-[#f9f6f0] px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={postForm.category}
                  onChange={(e) => setPostForm({ ...postForm, category: e.target.value })}
                  className="rounded-xl border border-stone-300 bg-[#f9f6f0] px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  <option>Sermon Notes</option>
                  <option>Devotional</option>
                  <option>Church News</option>
                  <option>Events</option>
                  <option>Missions</option>
                </select>
                <select
                  value={postForm.status}
                  onChange={(e) => setPostForm({ ...postForm, status: e.target.value })}
                  className="rounded-xl border border-stone-300 bg-[#f9f6f0] px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
              <input
                placeholder="Author"
                value={postForm.author_name}
                onChange={(e) => setPostForm({ ...postForm, author_name: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-[#f9f6f0] px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <div>
                <label className="block text-xs text-stone-500">Upload Cover Image (JPEG/PNG/WebP)</label>
                <input type="file" accept="image/*" onChange={handleImageUpload} className="mt-1 text-xs" />
              </div>
              <textarea
                required
                rows={2}
                placeholder="Short excerpt..."
                value={postForm.excerpt}
                onChange={(e) => setPostForm({ ...postForm, excerpt: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-[#f9f6f0] px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <textarea
                required
                rows={6}
                placeholder="Full sermon notes or announcement..."
                value={postForm.content}
                onChange={(e) => setPostForm({ ...postForm, content: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-[#f9f6f0] px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="rounded-full bg-[#102038] px-5 py-2 text-xs font-semibold text-white dark:bg-[#b85d43] dark:text-slate-950"
                >
                  {editingPost ? 'Update Post' : 'Publish Post'}
                </button>
                {editingPost && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPost(null);
                      setPostForm(EMPTY_POST);
                    }}
                    className="rounded-full border border-stone-300 px-4 py-2 text-xs"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="space-y-3 lg:col-span-7">
              {posts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#b85d43]">
                      {p.category} • {p.status}
                    </span>
                    <h3 className="font-serif text-lg font-semibold">{p.title}</h3>
                    <p className="text-xs text-stone-500">{p.author_name}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPost(p.id);
                        setPostForm(p);
                      }}
                      className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium dark:border-slate-700"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePost(p.id)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'events' && (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleCreateEvent}
              className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5"
            >
              <h2 className="font-serif text-xl font-semibold">Create Event</h2>
              <input
                required
                placeholder="Event Title"
                value={eventForm.title}
                onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-[#f9f6f0] px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                required
                type="datetime-local"
                value={eventForm.event_date}
                onChange={(e) => setEventForm({ ...eventForm, event_date: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-[#f9f6f0] px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Location"
                  value={eventForm.location}
                  onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                  className="rounded-xl border border-stone-300 bg-[#f9f6f0] px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                <input
                  type="number"
                  min={1}
                  placeholder="Capacity"
                  value={eventForm.capacity}
                  onChange={(e) => setEventForm({ ...eventForm, capacity: Number(e.target.value) })}
                  className="rounded-xl border border-stone-300 bg-[#f9f6f0] px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <textarea
                required
                rows={3}
                placeholder="Event description..."
                value={eventForm.description}
                onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-[#f9f6f0] px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="submit"
                className="rounded-full bg-[#102038] px-5 py-2 text-xs font-semibold text-white dark:bg-[#b85d43] dark:text-slate-950"
              >
                Add Event
              </button>
            </form>

            <div className="space-y-4 lg:col-span-7">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <p className="font-mono text-[10px] uppercase text-[#b85d43]">
                      {new Date(ev.event_date).toLocaleString()} • {ev.rsvp_count}/{ev.capacity} RSVPs
                    </p>
                    <h3 className="font-serif text-lg font-semibold">{ev.title}</h3>
                    <p className="text-xs text-stone-500">{ev.location}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteEvent(ev.id)}
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}

              {rsvps.length > 0 && (
                <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <h3 className="font-serif text-lg font-semibold">Recent Event RSVPs</h3>
                  <ul className="mt-3 space-y-2 text-xs">
                    {rsvps.map((r) => (
                      <li key={r.id} className="flex justify-between border-b border-stone-100 pb-1.5 dark:border-slate-800">
                        <span>
                          <strong>{r.name}</strong> ({r.guests} seats) — {r.event_title}
                        </span>
                        <span className="text-stone-400">{r.email}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'giving' && (
          <div className="mt-8 space-y-3">
            {donations.length === 0 ? (
              <p className="text-sm text-stone-500">No gifts recorded yet.</p>
            ) : (
              donations.map((d) => (
                <div
                  key={d.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <span className="font-mono text-[10px] uppercase text-[#b85d43]">
                      {d.reference_code} • {d.frequency === 'monthly' ? 'Monthly' : 'One-Time'} • {d.fund}
                    </span>
                    <h3 className="font-serif text-lg font-semibold">
                      {d.donor_name} ({d.donor_email})
                    </h3>
                    {d.note && <p className="text-xs text-stone-500">Note: {d.note}</p>}
                  </div>
                  <p className="font-serif text-2xl font-semibold text-emerald-600">
                    ${(d.amount_cents / 100).toFixed(2)}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'messages' && (
          <div className="mt-8 space-y-4">
            {messages.length === 0 ? (
              <p className="text-sm text-stone-500">No prayer requests or messages yet.</p>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[#b85d43]">
                        {m.organization || 'General'} • {m.status}
                      </span>
                      <h3 className="font-serif text-xl font-semibold">{m.subject}</h3>
                      <p className="text-xs text-stone-500">
                        {m.name} ({m.email})
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {m.status !== 'read' && (
                        <button
                          type="button"
                          onClick={() => handleMessageStatus(m.id, 'read')}
                          className="rounded-lg border border-stone-300 px-3 py-1 text-xs dark:border-slate-700"
                        >
                          Mark Read
                        </button>
                      )}
                      {m.status !== 'archived' && (
                        <button
                          type="button"
                          onClick={() => handleMessageStatus(m.id, 'archived')}
                          className="rounded-lg border border-stone-300 px-3 py-1 text-xs dark:border-slate-700"
                        >
                          Archive
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="mt-3 whitespace-pre-line text-sm text-stone-700 dark:text-stone-300">{m.message}</p>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'content' && (
          <div className="mt-8 grid gap-8 md:grid-cols-2">
            <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-serif text-xl font-semibold">Hero Section Copy</h2>
              <input
                placeholder="Eyebrow"
                value={heroForm.eyebrow || ''}
                onChange={(e) => setHeroForm({ ...heroForm, eyebrow: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-[#f9f6f0] px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <textarea
                rows={2}
                placeholder="Subheadline"
                value={heroForm.subheadline || ''}
                onChange={(e) => setHeroForm({ ...heroForm, subheadline: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-[#f9f6f0] px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                placeholder="Scripture Verse"
                value={heroForm.verseText || ''}
                onChange={(e) => setHeroForm({ ...heroForm, verseText: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-[#f9f6f0] px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="button"
                onClick={() => handleSaveContent('hero', heroForm)}
                className="rounded-full bg-[#102038] px-5 py-2 text-xs font-semibold text-white dark:bg-[#b85d43] dark:text-slate-950"
              >
                Save Hero Copy
              </button>
            </div>

            <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-serif text-xl font-semibold">Service Times &amp; Contact</h2>
              <input
                placeholder="Sunday Times"
                value={contactForm.sundayTimes || ''}
                onChange={(e) => setContactForm({ ...contactForm, sundayTimes: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-[#f9f6f0] px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                placeholder="Midweek Times"
                value={contactForm.midweekTimes || ''}
                onChange={(e) => setContactForm({ ...contactForm, midweekTimes: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-[#f9f6f0] px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                placeholder="Address"
                value={contactForm.address || ''}
                onChange={(e) => setContactForm({ ...contactForm, address: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-[#f9f6f0] px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="button"
                onClick={() => handleSaveContent('contact', contactForm)}
                className="rounded-full bg-[#102038] px-5 py-2 text-xs font-semibold text-white dark:bg-[#b85d43] dark:text-slate-950"
              >
                Save Contact Info
              </button>
            </div>
          </div>
        )}

        {tab === 'security' && (
          <div className="mt-8 grid gap-8 md:grid-cols-2">
            <form
              onSubmit={handlePasswordChange}
              className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
            >
              <h2 className="font-serif text-xl font-semibold">Change Admin Password</h2>
              <input
                required
                type="password"
                placeholder="Current password"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-[#f9f6f0] px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                required
                type="password"
                placeholder="New password (10+ chars, upper, lower, number)"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-[#f9f6f0] px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="submit"
                className="rounded-full bg-[#102038] px-5 py-2 text-xs font-semibold text-white dark:bg-[#b85d43] dark:text-slate-950"
              >
                Update Password
              </button>
            </form>

            <div className="rounded-2xl border border-stone-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-serif text-xl font-semibold">Recent Audit Trail</h2>
              <ul className="mt-4 space-y-2 text-xs text-stone-600 dark:text-stone-300">
                {auditLogs.map((log) => (
                  <li key={log.id} className="flex justify-between border-b border-stone-100 pb-1.5 dark:border-slate-800">
                    <span>
                      <strong>{log.action}</strong> {log.target_type ? `(${log.target_type})` : ''}
                    </span>
                    <span className="text-stone-400">{new Date(log.created_at).toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

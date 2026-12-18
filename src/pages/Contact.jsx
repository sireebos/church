import { useState } from 'react';
import { Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import Seo from '../components/Seo.jsx';
import { apiRequest } from '../lib/api.js';
import { useSiteContent } from '../lib/useSiteContent.js';

export default function Contact() {
  const { content } = useSiteContent();
  const contact = content.contact || {};
  const settings = content.settings || {};

  const [form, setForm] = useState({
    name: '',
    email: '',
    organization: 'Prayer Request',
    subject: '',
    message: '',
    website: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback({ type: '', text: '' });
    try {
      const res = await apiRequest('/api/contact', {
        method: 'POST',
        body: form,
      });
      setFeedback({ type: 'success', text: res.message || 'Thank you! We received your message.' });
      setForm({ name: '', email: '', organization: 'Prayer Request', subject: '', message: '', website: '' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Could not send message.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Seo
        title="Contact & Prayer — The Heroes Faith Gospel Church Inc"
        description="Plan your Sunday visit, send a prayer request, or reach out to our pastoral office."
      />

      <section className="border-b border-[var(--line)] py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-2)]">Connect</p>
          <h1 className="font-display mt-2 text-4xl font-black uppercase sm:text-6xl text-[var(--ink)] sm:text-6xl">
            Plan a Visit or Share a Prayer
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[var(--ink-2)] sm:text-base">
            Have a question about Sunday services, children’s check-in, or small groups? Send us a note.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="space-y-5  border border-[var(--line)] bg-[var(--surface)] p-6">
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 text-[var(--ink)]" />
                <div>
                  <p className="text-xs font-semibold text-[var(--ink)]">Service Times</p>
                  <p className="mt-0.5 text-xs text-[var(--ink-2)]">{contact.sundayTimes}</p>
                  <p className="text-xs text-[var(--ink-2)]">{contact.midweekTimes}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 text-[var(--ink)]" />
                <div>
                  <p className="text-xs font-semibold text-[var(--ink)]">Sanctuary Address</p>
                  <p className="mt-0.5 text-xs text-[var(--ink-2)]">{contact.address}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 text-[var(--ink)]" />
                <div>
                  <p className="text-xs font-semibold text-[var(--ink)]">Church Office</p>
                  <p className="mt-0.5 text-xs text-[var(--ink-2)]">{contact.phone}</p>
                  <p className="text-[11px] text-[var(--ink-2)]">{contact.officeHours}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 text-[var(--ink)]" />
                <div>
                  <p className="text-xs font-semibold text-[var(--ink)]">Email</p>
                  <p className="mt-0.5 text-xs text-[var(--ink-2)]">{contact.email}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className=" border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8">
              {settings.contactFormEnabled === false ? (
                <p className=" border border-[var(--line)] bg-[var(--raise)] p-4 text-xs text-[var(--ink)]">
                  {settings.disabledNotice}
                </p>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <input
                    type="text"
                    name="website"
                    value={form.website}
                    onChange={(e) => setForm({ ...form, website: e.target.value })}
                    className="hidden"
                    tabIndex={-1}
                    autoComplete="off"
                  />

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--ink-2)]">
                        Name *
                      </label>
                      <input
                        required
                        type="text"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="Jane Doe"
                        className="mt-1.5 w-full  border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--ink-2)]">
                        Email *
                      </label>
                      <input
                        required
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="jane@example.com"
                        className="mt-1.5 w-full  border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--ink-2)]">
                        Topic
                      </label>
                      <select
                        value={form.organization}
                        onChange={(e) => setForm({ ...form, organization: e.target.value })}
                        className="mt-1.5 w-full  border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                      >
                        <option>Prayer Request</option>
                        <option>Plan a Sunday Visit</option>
                        <option>Join a Home Group</option>
                        <option>Volunteer / Outreach</option>
                        <option>General Inquiry</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--ink-2)]">
                        Subject *
                      </label>
                      <input
                        required
                        type="text"
                        value={form.subject}
                        onChange={(e) => setForm({ ...form, subject: e.target.value })}
                        placeholder="Visiting this Sunday"
                        className="mt-1.5 w-full  border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--ink-2)]">
                      Message *
                    </label>
                    <textarea
                      required
                      minLength={10}
                      rows={4}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder="Share your prayer request, question, or visit details..."
                      className="mt-1.5 w-full  border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                    />
                  </div>

                  {feedback.text && (
                    <div className=" border border-[var(--line)] bg-[var(--raise)] px-3 py-2.5 text-xs text-[var(--ink)]">
                      {feedback.text}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2  bg-[var(--accent)] px-5 py-2.5 text-xs font-medium text-[var(--accent-inv)] transition hover:opacity-85 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {submitting ? 'Sending...' : 'Send Message'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

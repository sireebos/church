import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, MapPin, Users, X } from 'lucide-react';
import Seo from '../components/Seo.jsx';
import { apiRequest } from '../lib/api.js';

export default function Events() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [rsvpForm, setRsvpForm] = useState({ name: '', email: '', guests: 1, notes: '' });
  const [rsvpStatus, setRsvpStatus] = useState({ type: '', text: '' });
  const [submitting, setSubmitting] = useState(false);

  const loadEvents = () => {
    apiRequest('/api/events')
      .then((res) => setEvents(res.events || []))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const handleRsvp = async (e) => {
    e.preventDefault();
    if (!selectedEvent) return;
    setSubmitting(true);
    setRsvpStatus({ type: '', text: '' });
    try {
      const res = await apiRequest(`/api/events/${selectedEvent.id}/rsvp`, {
        method: 'POST',
        body: rsvpForm,
      });
      setRsvpStatus({ type: 'success', text: res.message });
      setRsvpForm({ name: '', email: '', guests: 1, notes: '' });
      loadEvents();
    } catch (err) {
      setRsvpStatus({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Seo
        title="Upcoming Events — The Heroes Faith Gospel Church Inc"
        description="Register for upcoming worship gatherings and community outreach mornings."
      />

      <section className="border-b border-[var(--line)] py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--ink-2)]">Calendar</p>
          <h1 className="font-display mt-2 text-4xl font-black uppercase sm:text-6xl text-[var(--ink)] sm:text-6xl">Upcoming Events</h1>
          <p className="mt-3 max-w-2xl text-sm text-[var(--ink-2)] sm:text-base">
            Reserve a seat, volunteer for outreach, or join a newcomers lunch.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6">
        {loading ? (
          <div className="grid gap-6 md:grid-cols-2">
            {[1, 2].map((n) => (
              <div key={n} className="h-80 animate-pulse  bg-[var(--raise)]" />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {events.map((ev) => {
              const seatsLeft = Math.max(Number(ev.capacity || 100) - Number(ev.rsvp_count || 0), 0);
              return (
                <div
                  key={ev.id}
                  className="flex flex-col overflow-hidden  border border-[var(--line)] bg-[var(--surface)] transition hover:border-[var(--line-hover)]"
                >
                  <img
                    src={ev.image || '/images/sanctuary-hero.jpg'}
                    alt={ev.title}
                    className="h-52 w-full border-b border-[var(--line)] object-cover"
                  />
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-[var(--ink-2)]">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3 w-3" />
                        {new Date(ev.event_date).toLocaleString(undefined, {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {seatsLeft} left
                      </span>
                    </div>

                    <h2 className="mt-2.5 text-lg font-semibold text-[var(--ink)]">{ev.title}</h2>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--ink-2)]">
                      <MapPin className="h-3.5 w-3.5" />
                      {ev.location}
                    </p>
                    <p className="mt-2.5 flex-1 text-xs leading-relaxed text-[var(--ink-2)]">{ev.description}</p>

                    <button
                      type="button"
                      disabled={seatsLeft === 0}
                      onClick={() => {
                        setSelectedEvent(ev);
                        setRsvpStatus({ type: '', text: '' });
                      }}
                      className="mt-5 w-full  bg-[var(--accent)] py-2.5 text-xs font-medium text-[var(--accent-inv)] transition hover:opacity-85 disabled:opacity-50"
                    >
                      {seatsLeft === 0 ? 'Event Full' : 'RSVP / Reserve Seat'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto  border border-[var(--line)] bg-[var(--surface)] p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-2)]">Event RSVP</p>
                <h3 className="mt-1 text-lg font-semibold text-[var(--ink)]">{selectedEvent.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className=" p-1 text-[var(--ink-2)] hover:bg-[var(--raise)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {rsvpStatus.type === 'success' ? (
              <div className="mt-5  border border-[var(--line)] bg-[var(--raise)] p-5 text-center">
                <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-500" />
                <p className="mt-2 text-xs text-[var(--ink)]">{rsvpStatus.text}</p>
                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                  className="mt-4  bg-[var(--accent)] px-5 py-2 text-xs font-medium text-[var(--accent-inv)]"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleRsvp} className="mt-4 space-y-3">
                <input
                  required
                  placeholder="Full Name *"
                  value={rsvpForm.name}
                  onChange={(e) => setRsvpForm({ ...rsvpForm, name: e.target.value })}
                  className="w-full  border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                />
                <input
                  required
                  type="email"
                  placeholder="Email Address *"
                  value={rsvpForm.email}
                  onChange={(e) => setRsvpForm({ ...rsvpForm, email: e.target.value })}
                  className="w-full  border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                />
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--ink-2)]">
                    Seats
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={rsvpForm.guests}
                    onChange={(e) => setRsvpForm({ ...rsvpForm, guests: Number(e.target.value) })}
                    className="mt-1 w-full  border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Optional notes"
                  value={rsvpForm.notes}
                  onChange={(e) => setRsvpForm({ ...rsvpForm, notes: e.target.value })}
                  className="w-full  border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                />

                {rsvpStatus.text && (
                  <p className=" border border-[var(--line)] bg-[var(--raise)] px-3 py-2 text-xs text-rose-500">
                    {rsvpStatus.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full  bg-[var(--accent)] py-2.5 text-xs font-medium text-[var(--accent-inv)]"
                >
                  {submitting ? 'Confirming...' : 'Confirm Registration'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}

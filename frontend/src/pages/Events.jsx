import { useCallback, useEffect, useState } from "react";
import { eventsApi } from "../api";
import { describeError } from "../api/client";
import BookingModal from "../components/BookingModal.jsx";
import EventFilters, { EMPTY_FILTERS, filtersToParams, hasActiveFilters } from "../components/EventFilters.jsx";
import TicketCard from "../components/TicketCard.jsx";
import { EmptyState, ErrorPanel, PageHeader, Spinner } from "../components/ui.jsx";
import { plural } from "../lib/format";

export default function Events() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [applied, setApplied] = useState(EMPTY_FILTERS); // debounced copy that drives fetching
  const [events, setEvents] = useState(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [bookingEvent, setBookingEvent] = useState(null);

  // Wait for a pause in typing before querying the API.
  useEffect(() => {
    const t = setTimeout(() => setApplied(filters), 300);
    return () => clearTimeout(t);
  }, [filters]);

  useEffect(() => {
    let cancelled = false;
    const params = filtersToParams(applied);
    const filtered = Object.keys(params).length > 0;
    setError("");
    (filtered ? eventsApi.search(params) : eventsApi.list())
      .then((data) => !cancelled && setEvents(data))
      .catch((err) => !cancelled && setError(describeError(err)));
    return () => {
      cancelled = true;
    };
  }, [applied, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  // After a booking attempt, update seats in place (or reload when we do not know the new state).
  const handleChanged = (updated) => {
    if (updated) setEvents((list) => list?.map((e) => (e.id === updated.id ? updated : e)));
    else reload();
  };

  return (
    <>
      <PageHeader title="Upcoming events" subtitle="Find something worth leaving the house for, then pick your seats." />
      <EventFilters filters={filters} onChange={setFilters} />

      {error ? (
        <ErrorPanel message={error} onRetry={reload} />
      ) : events === null ? (
        <Spinner label="Loading events…" />
      ) : events.length === 0 ? (
        <EmptyState title={hasActiveFilters(applied) ? "No events match those filters" : "No upcoming events yet"}>
          {hasActiveFilters(applied) ? (
            <>
              Try a wider date range or price range.
              <div className="mt-4">
                <button type="button" className="btn btn-ghost" onClick={() => setFilters(EMPTY_FILTERS)}>
                  Clear filters
                </button>
              </div>
            </>
          ) : (
            "Check back soon, or ask an administrator to add one."
          )}
        </EmptyState>
      ) : (
        <>
          <p className="mb-3 text-sm text-ink-faint" aria-live="polite">
            {plural(events.length, "event")} found
          </p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <TicketCard key={event.id} event={event} onBook={setBookingEvent} />
            ))}
          </div>
        </>
      )}

      {bookingEvent && (
        <BookingModal event={bookingEvent} onClose={() => setBookingEvent(null)} onChanged={handleChanged} />
      )}
    </>
  );
}

import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { eventsApi } from "../api";
import { ApiError, describeError } from "../api/client";
import BookingModal from "../components/BookingModal.jsx";
import { ArrowLeftIcon, ClockIcon, PinIcon } from "../components/icons.jsx";
import { CategoryChip, ErrorPanel, Spinner, StatusChip } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { categoryMeta } from "../lib/categories";
import { eventState, formatDate, formatMoney, formatTime } from "../lib/format";

export default function EventDetail() {
  const { id } = useParams();
  const { isAdmin } = useAuth();
  const [event, setEvent] = useState(null);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [booking, setBooking] = useState(false);

  const load = useCallback(() => {
    setError("");
    return eventsApi
      .get(id)
      .then(setEvent)
      .catch((err) => {
        if (err instanceof ApiError && err.status === 404) setNotFound(true);
        else setError(describeError(err));
      });
  }, [id]);

  useEffect(() => {
    setEvent(null);
    setNotFound(false);
    load();
  }, [load]);

  const back = (
    <Link to="/" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-ink-soft hover:text-ink">
      <ArrowLeftIcon /> All events
    </Link>
  );

  if (notFound) {
    return (
      <>
        {back}
        <ErrorPanel message="We couldn't find that event. It may have been removed." />
      </>
    );
  }
  if (error) {
    return (
      <>
        {back}
        <ErrorPanel message={error} onRetry={load} />
      </>
    );
  }
  if (!event) return <Spinner label="Loading event…" />;

  const meta = categoryMeta(event.category);
  const state = eventState(event);

  return (
    <>
      {back}
      <article className="ticket mx-auto max-w-3xl">
        <div className={`h-2 ${meta.bar}`} aria-hidden="true" />
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <CategoryChip category={event.category} />
            <span className="text-xs text-ink-faint">Code {event.code}</span>
            {state.key === "started" && <StatusChip kind="past">Started</StatusChip>}
            {state.key === "soldout" && <StatusChip kind="soldout">Sold out</StatusChip>}
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{event.name}</h1>

          <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <ClockIcon className="mt-0.5 text-ink-faint" />
              <div>
                <dt className="sr-only">When</dt>
                <dd>
                  <span className="font-medium">{formatDate(event.starts_at)}</span>
                  <br />
                  <span className="text-ink-soft">{formatTime(event.starts_at)}</span>
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <PinIcon className="mt-0.5 text-ink-faint" />
              <div>
                <dt className="sr-only">Where</dt>
                <dd className="font-medium">{event.venue}</dd>
              </div>
            </div>
          </dl>

          {event.description && (
            <p className="mt-6 max-w-prose whitespace-pre-line leading-relaxed text-ink-soft">{event.description}</p>
          )}
        </div>

        <div className="ticket-perf" />

        <div className="flex flex-wrap items-center justify-between gap-4 p-6 sm:px-8">
          <div>
            <p className="font-display text-2xl font-semibold">
              {formatMoney(event.ticket_price)}
              <span className="ml-1 text-sm font-normal text-ink-faint">per ticket</span>
            </p>
            <p className={`text-sm font-medium ${state.key === "low" ? "text-amber-700" : state.canBook ? "text-ink-faint" : "text-rose-700"}`}>
              {state.label}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {isAdmin && (
              <Link to={`/admin/events/${event.id}/edit`} className="btn btn-ghost">
                Edit event
              </Link>
            )}
            <button type="button" className="btn btn-primary" disabled={!state.canBook} onClick={() => setBooking(true)}>
              {state.canBook ? "Book tickets" : state.cta}
            </button>
          </div>
        </div>
      </article>

      {booking && (
        <BookingModal
          event={event}
          onClose={() => setBooking(false)}
          onChanged={(updated) => (updated ? setEvent(updated) : load())}
        />
      )}
    </>
  );
}

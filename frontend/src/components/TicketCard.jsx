import { Link } from "react-router-dom";
import { categoryMeta } from "../lib/categories";
import { dayParts, eventState, formatMoney, formatTime } from "../lib/format";
import { CategoryChip } from "./ui.jsx";
import { ClockIcon, PinIcon } from "./icons.jsx";

/** An event rendered as a ticket: details above the tear line, price and action below. */
export default function TicketCard({ event, onBook }) {
  const meta = categoryMeta(event.category);
  const state = eventState(event);
  const { day, month } = dayParts(event.starts_at);

  const seatsTone =
    state.key === "low" ? "text-amber-700" : state.key === "open" ? "text-ink-faint" : "text-rose-700";

  return (
    <article className="ticket">
      <div className={`h-1.5 ${meta.bar}`} aria-hidden="true" />

      <div className="flex gap-4 p-5">
        <div className="w-12 shrink-0 text-center" aria-hidden="true">
          <div className="font-display text-3xl font-bold leading-none">{day}</div>
          <div className="mt-1 text-xs font-medium text-ink-faint">{month}</div>
        </div>
        <div className="min-w-0 flex-1">
          <CategoryChip category={event.category} />
          <h3 className="mt-2 text-xl font-semibold leading-snug">
            <Link to={`/events/${event.id}`} className="hover:underline">
              {event.name}
            </Link>
          </h3>
          <p className="mt-2 flex items-center gap-2 text-sm text-ink-soft">
            <PinIcon className="shrink-0 text-ink-faint" />
            <span className="truncate">{event.venue}</span>
          </p>
          <p className="mt-1 flex items-center gap-2 text-sm text-ink-soft">
            <ClockIcon className="shrink-0 text-ink-faint" />
            <time dateTime={event.starts_at}>{formatTime(event.starts_at)}</time>
          </p>
        </div>
      </div>

      <div className="ticket-perf" />

      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <div>
          <p className="font-display text-lg font-semibold">
            {formatMoney(event.ticket_price)}
            <span className="ml-1 text-xs font-normal text-ink-faint">per ticket</span>
          </p>
          <p className={`text-xs font-medium ${seatsTone}`}>{state.label}</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!state.canBook}
          onClick={() => onBook(event)}
          aria-label={state.canBook ? `Book tickets for ${event.name}` : `${event.name}: ${state.label}`}
        >
          {state.cta}
        </button>
      </div>
    </article>
  );
}

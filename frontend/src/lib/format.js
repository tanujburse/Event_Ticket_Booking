const CURRENCY = import.meta.env?.VITE_CURRENCY || "INR";

export function formatMoney(value) {
  const n = Number(value);
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: CURRENCY,
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(n);
}

const dateFmt = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const timeFmt = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const dateTimeFmt = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export const formatDate = (iso) => dateFmt.format(new Date(iso));
export const formatTime = (iso) => timeFmt.format(new Date(iso));
export const formatDateTime = (iso) => dateTimeFmt.format(new Date(iso));

export function dayParts(iso) {
  const d = new Date(iso);
  return {
    day: d.getDate(),
    month: d.toLocaleString(undefined, { month: "short" }),
    year: d.getFullYear(),
  };
}

const pad = (n) => String(n).padStart(2, "0");

/** ISO string -> value for <input type="datetime-local"> (local time). */
export function toLocalInput(iso) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** <input type="datetime-local"> value -> UTC ISO string for the API. */
export const fromLocalInput = (value) => new Date(value).toISOString();

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** What a user can do with an event right now. */
export function eventState(event) {
  const started = event.has_started || new Date(event.starts_at) <= new Date();
  if (started) return { key: "started", label: "Already started", cta: "Started", canBook: false };
  if (event.seats_available <= 0) return { key: "soldout", label: "Sold out", cta: "Sold out", canBook: false };
  if (event.seats_available <= 10) {
    return { key: "low", label: `Only ${plural(event.seats_available, "seat")} left`, cta: "Book", canBook: true };
  }
  return { key: "open", label: `${event.seats_available} seats left`, cta: "Book", canBook: true };
}

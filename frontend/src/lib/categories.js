// Category colour is information: it appears on the ticket's top band and chip.
// Full class strings are written out so Tailwind can detect them.
export const CATEGORIES = [
  { value: "concert", label: "Concert", bar: "bg-rose-500", chip: "bg-rose-50 text-rose-800 ring-rose-200" },
  { value: "conference", label: "Conference", bar: "bg-sky-500", chip: "bg-sky-50 text-sky-800 ring-sky-200" },
  { value: "sports", label: "Sports", bar: "bg-emerald-500", chip: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  { value: "theatre", label: "Theatre", bar: "bg-violet-500", chip: "bg-violet-50 text-violet-800 ring-violet-200" },
];

export const categoryMeta = (value) =>
  CATEGORIES.find((c) => c.value === value) || {
    value,
    label: value,
    bar: "bg-ink-faint",
    chip: "bg-paper text-ink ring-line",
  };

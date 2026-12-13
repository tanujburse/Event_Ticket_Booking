import { Logo } from "./icons.jsx";

/** The sign-in/register form, presented as a ticket with the alternate action on the stub. */
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-2 text-ink">
          <Logo className="h-8 w-8" />
          <span className="font-display text-2xl font-bold tracking-tight">Book My Show</span>
        </div>
        <div className="ticket">
          <div className="h-1.5 bg-gradient-to-r from-rose-500 via-sky-500 to-violet-500" aria-hidden="true" />
          <div className="p-6 sm:p-8">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-1 text-sm text-ink-faint">{subtitle}</p>
            <div className="mt-6">{children}</div>
          </div>
          <div className="ticket-perf" />
          <div className="px-6 py-4 text-center text-sm text-ink-soft sm:px-8">{footer}</div>
        </div>
      </div>
    </div>
  );
}

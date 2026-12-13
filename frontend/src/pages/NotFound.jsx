import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <p className="mt-2 text-ink-faint">The page you're looking for doesn't exist or has moved.</p>
      <Link to="/" className="btn btn-primary mt-6">
        Back to events
      </Link>
    </div>
  );
}

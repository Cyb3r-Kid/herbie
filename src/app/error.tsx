"use client";
import Link from "next/link";
export default function ErrorPage({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="not-found">
      <p className="eyebrow">A LITTLE PAUSE</p>
      <h1>
        Our garden needs
        <br />
        <em>a moment.</em>
      </h1>
      <p className="muted">
        We could not load this page. Please try again shortly.
      </p>
      <button className="button" onClick={reset}>
        Try again
      </button>
      <p style={{ marginTop: 20 }}>
        <Link className="text-link" href="/">
          Back to HERBIE
        </Link>
      </p>
    </div>
  );
}

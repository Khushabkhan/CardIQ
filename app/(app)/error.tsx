"use client";

/** Catches any unexpected page error so nothing crashes to a blank screen. */
export default function AppError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <section role="alert" className="card space-y-3">
      <h1 className="text-lg font-medium">Something went wrong</h1>
      <p className="text-muted">We could not show this page. Your data is safe. Please try again.</p>
      <button className="btn" onClick={retry}>Try again</button>
    </section>
  );
}

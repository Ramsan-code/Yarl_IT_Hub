"use client";

export default function AdminError({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="admin-card p-8">
      <h1 className="text-xl font-semibold">This page could not load</h1>
      <p className="my-3 text-sm">Try loading it again.</p>
      <button className="admin-button" onClick={reset}>
        Retry
      </button>
    </div>
  );
}

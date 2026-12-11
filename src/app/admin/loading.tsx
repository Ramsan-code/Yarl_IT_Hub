export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading admin content"
      className="grid gap-4 sm:grid-cols-2"
    >
      <div className="admin-card h-32 motion-safe:animate-pulse" />
      <div className="admin-card h-32 motion-safe:animate-pulse" />
      <div className="admin-card h-64 motion-safe:animate-pulse sm:col-span-2" />
    </div>
  );
}

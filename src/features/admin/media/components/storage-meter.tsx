import type { cloudStorage } from "../services/storage";

export function StorageMeter({
  usage,
}: {
  usage: Awaited<ReturnType<typeof cloudStorage>>;
}) {
  if (usage.status !== "connected") return null;
  const storage = usage.storage;
  const credits = usage.credits;
  return (
    <div className="grid gap-2 text-sm">
      {storage && (
        <p>
          Cloud storage ·{" "}
          {(storage.usage / 1_048_576).toLocaleString(undefined, {
            maximumFractionDigits: 1,
          })}{" "}
          MB
        </p>
      )}
      {storage?.limit && (
        <meter
          aria-label="Cloudinary storage"
          max={storage.limit}
          value={Math.min(storage.usage, storage.limit)}
          className="w-full"
        />
      )}
      {!storage?.limit && credits?.limit && (
        <>
          <p>
            Cloudinary credits · {credits.usage.toFixed(1)} of {credits.limit}
          </p>
          <meter
            aria-label="Cloudinary credits"
            max={credits.limit}
            value={Math.min(credits.usage, credits.limit)}
            className="w-full"
          />
        </>
      )}
    </div>
  );
}

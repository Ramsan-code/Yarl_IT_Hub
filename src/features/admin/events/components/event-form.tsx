"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { saveEvent } from "../actions/events";
import { slugify } from "../schemas/event";
import { ImageUploader } from "../../media/components/uploader";
import { Editor } from "./editor";
import { Story } from "./story";

export type EventFields = {
  title: string;
  slug: string;
  description: string;
  story: string;
  date: string;
  endDate: string;
  location: string;
  latitude: string;
  longitude: string;
  categoryId: string;
  tags: string;
  partners: string;
  hoursVolunteered: number;
  peopleHelped: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  scheduledAt: string;
  featured: boolean;
  metaTitle: string;
  metaDescription: string;
  ogImage: string;
};

export function EventForm({
  id,
  version,
  initial,
  categories,
  editable,
  actor,
  cover,
}: {
  id?: string;
  version?: string;
  initial: EventFields;
  categories: { id: string; name: string }[];
  editable: boolean;
  actor: string;
  cover?: { url: string; altText: string };
}) {
  const router = useRouter();
  const [hydrated, setHydrated] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const key = `volunteer-event-draft:${actor}:${id ?? "new"}`;
  const form = useForm<EventFields>({ defaultValues: initial });
  const { register, reset, handleSubmit, setValue, control, formState } = form;
  const watched = useWatch({ control });
  const latest = useRef(version);
  const paused = useRef(false);

  useEffect(() => {
    if (initial.scheduledAt.endsWith("Z")) {
      const date = new Date(initial.scheduledAt);
      const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
        .toISOString()
        .slice(0, 16);
      reset({ ...initial, scheduledAt: local });
    }
    if (editable) {
      try {
        const cached = localStorage.getItem(key);
        if (cached) {
          const draft = JSON.parse(cached);
          if (draft.version === version) {
            reset(draft.fields, { keepDefaultValues: true });
            setSaved("Recovered local draft");
          }
        }
      } catch {}
    }
    setHydrated(true);
  }, [editable, initial, key, reset, version]);

  useEffect(() => {
    if (!hydrated || !editable || !formState.isDirty) return;
    const timer = setTimeout(() => {
      if (paused.current) return;
      try {
        localStorage.setItem(
          key,
          JSON.stringify({ version: latest.current, fields: watched }),
        );
        setSaved("Draft saved on this device");
      } catch {
        setSaved("Local draft could not be saved");
      }
    }, 650);
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    function warnLink(event: MouseEvent) {
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("a[href]") &&
        !window.confirm("Leave with unpublished changes?")
      )
        event.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", warnLink, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", warnLink, true);
    };
  }, [editable, formState.isDirty, hydrated, key, watched]);

  function submit(fields: EventFields) {
    setError("");
    start(async () => {
      const scheduledAt = fields.scheduledAt
        ? new Date(fields.scheduledAt).toISOString()
        : "";
      const result = await saveEvent({
        ...fields,
        scheduledAt,
        id,
        updatedAt: latest.current,
      });
      if (!result.success) {
        setError(result.error);
        return;
      }
      paused.current = !id;
      localStorage.removeItem(key);
      latest.current = result.data.updatedAt;
      reset({ ...fields, slug: result.data.slug });
      toast.success("Event saved.");
      if (!id) router.replace(`/admin/events/${result.data.id}/edit`);
      else router.refresh();
      setSaved("Saved");
    });
  }

  const fields = (
    name: keyof EventFields,
    label: string,
    type = "text",
    placeholder?: string,
  ) => (
    <label className="grid gap-1 text-sm">
      {label}
      <input
        type={type}
        placeholder={placeholder}
        {...register(name, { valueAsNumber: type === "number" })}
      />
    </label>
  );
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,.58fr)]">
      <form className="grid gap-4" onSubmit={handleSubmit(submit)}>
        <fieldset disabled={!editable || pending} className="grid gap-4">
          <section className="admin-card grid gap-4 p-5">
            <h2 className="font-semibold">Basic information</h2>
            {fields("title", "Title")}
            {fields(
              "slug",
              "Slug",
              "text",
              slugify(watched.title ?? "") || "Generated from the title",
            )}
            <label className="grid gap-1 text-sm">
              Short summary
              <textarea rows={3} {...register("description")} />
            </label>
            <div className="grid gap-1 text-sm">
              <span>Description</span>
              {hydrated && (
                <Editor
                  value={watched.story ?? ""}
                  editable={editable}
                  onChange={(value) =>
                    setValue("story", value, { shouldDirty: true })
                  }
                />
              )}
            </div>
          </section>
          <section className="admin-card grid gap-4 p-5 sm:grid-cols-2">
            <h2 className="font-semibold sm:col-span-2">Event details</h2>
            {fields("date", "Start date", "date")}
            {fields("endDate", "End date", "date")}
            {fields("location", "Location")}
            <label className="grid gap-1 text-sm">
              Category
              <select {...register("categoryId")}>
                <option value="">Uncategorized</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            {fields("latitude", "Latitude")}
            {fields("longitude", "Longitude")}
            {fields("hoursVolunteered", "Volunteer hours", "number")}
            {fields("peopleHelped", "People helped", "number")}
            {fields("tags", "Tags (comma-separated)")}
            {fields("partners", "Partners (comma-separated)")}
          </section>
          <section className="admin-card grid gap-4 p-5">
            <h2 className="font-semibold">Media</h2>
            {cover && (
              <img
                src={cover.url}
                alt={cover.altText}
                className="aspect-video w-full max-w-xs rounded-lg object-cover"
              />
            )}
            {id && editable && (
              <details>
                <summary className="cursor-pointer text-sm font-medium">
                  Upload images to this event
                </summary>
                <div className="mt-3">
                  <ImageUploader
                    eventId={id}
                    onComplete={() =>
                      toast.success("Image attached to this event.")
                    }
                  />
                </div>
              </details>
            )}
            {id ? (
              <Link
                className="admin-button justify-self-start"
                href={`/admin/media?event=${id}`}
              >
                Manage event images
              </Link>
            ) : (
              <p className="text-sm">Save the event to attach images.</p>
            )}
          </section>
          <section className="admin-card grid gap-4 p-5">
            <h2 className="font-semibold">Search and social previews</h2>
            {fields("metaTitle", "Meta title")}
            {fields("metaDescription", "Meta description")}
            {fields("ogImage", "Open Graph image URL", "url")}
            {watched.ogImage?.startsWith("https://") && (
              <img
                src={watched.ogImage}
                alt="Open Graph preview"
                className="max-h-40 rounded-lg object-contain"
              />
            )}
          </section>
          <section className="admin-card grid gap-4 p-5 sm:grid-cols-2">
            <h2 className="font-semibold sm:col-span-2">Publishing</h2>
            <label className="grid gap-1 text-sm">
              Status
              <select {...register("status")}>
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </label>
            {fields(
              "scheduledAt",
              "Schedule publication (local time)",
              "datetime-local",
            )}
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" {...register("featured")} />
              Featured event
            </label>
          </section>
        </fieldset>
        {error && (
          <p className="text-sm text-red-600" role="alert">
            {error}
          </p>
        )}
        {editable && (
          <div className="flex items-center gap-3">
            <button className="admin-primary" disabled={pending}>
              {pending ? "Saving…" : "Save event"}
            </button>
            <span
              aria-live="polite"
              className="text-sm text-[var(--admin-muted)]"
            >
              {saved}
            </span>
          </div>
        )}
      </form>
      <aside className="admin-card sticky top-24 hidden overflow-hidden xl:block">
        <p className="px-5 py-3 text-xs font-semibold uppercase text-[var(--admin-muted)]">
          Live preview
        </p>
        <div className="relative grid min-h-40 content-end overflow-hidden bg-[#183f34] p-5 text-white">
          {cover && (
            <img
              src={cover.url}
              alt=""
              className="absolute inset-0 size-full object-cover opacity-40"
            />
          )}
          <div className="relative">
            <p className="text-xs">
              {categories.find((category) => category.id === watched.categoryId)
                ?.name ?? "Community"}
            </p>
            <h2 className="mt-2 text-3xl font-semibold">
              {watched.title || "Untitled event"}
            </h2>
          </div>
        </div>
        <div className="grid gap-3 p-5">
          <p className="text-lg">{watched.description}</p>
          <Story value={watched.story ?? ""} />
          <p className="text-sm text-[var(--admin-muted)]">
            {watched.date} · {watched.location}
          </p>
        </div>
      </aside>
    </div>
  );
}

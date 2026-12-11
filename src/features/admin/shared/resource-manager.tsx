"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import type { z } from "zod";
import { ImageUploader } from "../media/components/uploader";
import { ConfirmDialog } from "./confirm-dialog";
import { EmptyState } from "./ui";
import {
  deleteResource,
  orderCategories,
  saveResource,
} from "./resource-actions";
import { icons, resources } from "./resource-schema";

type Kind = z.infer<typeof resources>;
export type Row = {
  id: string;
  title: string;
  subtitle: string;
  usage?: number;
  fields: Record<string, string | number | boolean | null>;
};
const titles: Record<Kind, string> = {
  category: "Category",
  tag: "Tag",
  testimonial: "Testimonial",
  team: "Team member",
};
const definitions: Record<
  Kind,
  {
    name: string;
    label: string;
    type?: string;
    initial?: string | number | boolean;
  }[]
> = {
  category: [
    { name: "name", label: "Name" },
    { name: "color", label: "Color", type: "color", initial: "#216d53" },
    { name: "icon", label: "Icon", type: "icon", initial: "tag" },
    { name: "order", label: "Order", type: "number", initial: 0 },
  ],
  tag: [{ name: "name", label: "Name" }],
  testimonial: [
    { name: "author", label: "Name" },
    { name: "role", label: "Role" },
    { name: "quote", label: "Quote", type: "textarea" },
    { name: "avatarUrl", label: "Photo URL", type: "url" },
    { name: "eventId", label: "Linked event", type: "event" },
    { name: "rating", label: "Rating (1–5)", type: "number", initial: 5 },
    { name: "order", label: "Display order", type: "number", initial: 0 },
    { name: "published", label: "Published", type: "checkbox", initial: true },
    { name: "featured", label: "Featured", type: "checkbox", initial: false },
  ],
  team: [
    { name: "name", label: "Name" },
    { name: "role", label: "Role" },
    { name: "bio", label: "Bio", type: "textarea" },
    { name: "photoUrl", label: "Photo URL", type: "url" },
    { name: "socials", label: "Social links, one per line", type: "textarea" },
    { name: "joinedAt", label: "Join date", type: "date" },
    { name: "hours", label: "Hours contributed", type: "number", initial: 0 },
    {
      name: "visible",
      label: "Visible on the public site",
      type: "checkbox",
      initial: true,
    },
  ],
};

export function ResourceManager({
  kind,
  rows,
  editable,
  events = [],
  create = false,
}: {
  kind: Kind;
  rows: Row[];
  editable: boolean;
  events?: { id: string; title: string }[];
  create?: boolean;
}) {
  const [editing, setEditing] = useState<Row | "new" | null>(
    create ? "new" : null,
  );
  const [deleting, setDeleting] = useState<Row | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [replacement, setReplacement] = useState("");
  const [pending, start] = useTransition();
  const drag = useRef<string | null>(null);
  const router = useRouter();
  const imageInput = useRef<HTMLInputElement>(null);
  const fields = definitions[kind];
  const current = typeof editing === "object" ? editing : null;

  function run(
    action: () => Promise<{ success: boolean; error?: string }>,
    after?: () => void,
  ) {
    start(async () => {
      const result = await action();
      if (result.success) {
        toast.success("Changes saved.");
        after?.();
        router.refresh();
      } else toast.error(result.error ?? "Could not save changes.");
    });
  }

  function reorder(id: string, next: number) {
    const ids = rows.map((row) => row.id);
    const previous = ids.indexOf(id);
    if (
      kind !== "category" ||
      previous < 0 ||
      next < 0 ||
      next >= ids.length ||
      next === previous
    )
      return;
    ids.splice(previous, 1);
    ids.splice(next, 0, id);
    run(() => orderCategories(ids));
  }

  return (
    <section className="admin-card p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-semibold">
          {kind === "category"
            ? "Categories"
            : kind === "team"
              ? "Team members"
              : `${titles[kind]}s`}
        </h2>
        {editable && (
          <button className="admin-primary" onClick={() => setEditing("new")}>
            Add {titles[kind].toLowerCase()}
          </button>
        )}
      </div>
      {editing && editable && (
        <form
          key={current?.id ?? "new"}
          className="mb-5 grid gap-3 rounded-xl border border-[var(--admin-line)] p-4 sm:grid-cols-2"
          action={(form) => {
            const values = Object.fromEntries(
              fields.map((field) => [
                field.name,
                field.type === "checkbox"
                  ? form.has(field.name)
                  : (form.get(field.name) ?? ""),
              ]),
            );
            run(
              () =>
                saveResource({ type: kind, id: current?.id, fields: values }),
              () => setEditing(null),
            );
          }}
        >
          <h3 className="font-semibold sm:col-span-2">
            {current ? "Edit" : "New"} {titles[kind].toLowerCase()}
          </h3>
          {fields.map((field) => {
            const value = current?.fields[field.name] ?? field.initial ?? "";
            return (
              <label
                key={field.name}
                className={
                  field.type === "checkbox"
                    ? "flex gap-2 text-sm"
                    : "grid gap-1 text-sm"
                }
              >
                {field.type === "checkbox" ? (
                  <>
                    <input
                      type="checkbox"
                      name={field.name}
                      defaultChecked={Boolean(value)}
                    />
                    {field.label}
                  </>
                ) : (
                  <>
                    {field.label}
                    {field.type === "textarea" ? (
                      <textarea
                        name={field.name}
                        defaultValue={String(value)}
                        rows={3}
                      />
                    ) : field.type === "icon" ? (
                      <select name={field.name} defaultValue={String(value)}>
                        {icons.map((icon) => (
                          <option key={icon}>{icon}</option>
                        ))}
                      </select>
                    ) : field.type === "event" ? (
                      <select name={field.name} defaultValue={String(value)}>
                        <option value="">No event</option>
                        {events.map((event) => (
                          <option value={event.id} key={event.id}>
                            {event.title}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        ref={
                          field.name === "avatarUrl" ||
                          field.name === "photoUrl"
                            ? imageInput
                            : undefined
                        }
                        name={field.name}
                        type={field.type ?? "text"}
                        defaultValue={String(value)}
                        required={[
                          "author",
                          "name",
                          "role",
                          "joinedAt",
                        ].includes(field.name)}
                      />
                    )}
                  </>
                )}
              </label>
            );
          })}
          {(kind === "testimonial" || kind === "team") && (
            <details className="sm:col-span-2">
              <summary className="cursor-pointer text-sm font-medium">
                Upload photo to Cloudinary
              </summary>
              <ImageUploader
                eventId=""
                single
                onComplete={async (id) => {
                  const response = await fetch(
                    `/api/media/${encodeURIComponent(id)}`,
                  );
                  if (response.ok && imageInput.current)
                    imageInput.current.value = (await response.json()).url;
                  else toast.error("Could not load the uploaded photo URL.");
                }}
              />
            </details>
          )}
          <div className="flex gap-2 sm:col-span-2">
            <button className="admin-primary" disabled={pending}>
              Save
            </button>
            <button
              type="button"
              className="admin-button"
              onClick={() => setEditing(null)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
      {rows.length ? (
        <ul className="divide-y divide-[var(--admin-line)]">
          {rows.map((row, index) => (
            <motion.li
              layout
              key={row.id}
              draggable={editable && kind === "category"}
              onDragStart={() => {
                drag.current = row.id;
              }}
              onDragOver={(event) => {
                if (drag.current) event.preventDefault();
              }}
              onDragEnd={() => {
                drag.current = null;
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (drag.current) reorder(drag.current, index);
                drag.current = null;
              }}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div>
                <p className="flex items-center gap-2 font-medium">
                  {kind === "category" && (
                    <span
                      className="size-3 rounded-full"
                      style={{ background: String(row.fields.color) }}
                    />
                  )}
                  {row.title}
                </p>
                <p className="mt-1 max-w-xl text-sm text-[var(--admin-muted)]">
                  {row.subtitle}
                </p>
              </div>
              {editable && (
                <div className="flex flex-wrap gap-2">
                  {kind === "category" && (
                    <>
                      <button
                        aria-label={`Move ${row.title} up`}
                        className="admin-button"
                        disabled={pending || index === 0}
                        onClick={() => reorder(row.id, index - 1)}
                      >
                        ↑
                      </button>
                      <button
                        aria-label={`Move ${row.title} down`}
                        className="admin-button"
                        disabled={pending || index === rows.length - 1}
                        onClick={() => reorder(row.id, index + 1)}
                      >
                        ↓
                      </button>
                    </>
                  )}
                  <button
                    className="admin-button"
                    onClick={() => setEditing(row)}
                  >
                    Edit
                  </button>
                  <button
                    className="admin-button"
                    onClick={() => {
                      setDeleting(row);
                      setReplacement("");
                      if (kind !== "category" || !row.usage) setConfirm(true);
                    }}
                  >
                    Delete
                  </button>
                </div>
              )}
            </motion.li>
          ))}
        </ul>
      ) : (
        <EmptyState>
          No{" "}
          {kind === "team" ? "team members" : `${titles[kind].toLowerCase()}s`}{" "}
          yet.
        </EmptyState>
      )}
      {deleting && kind === "category" && Boolean(deleting.usage) && (
        <div className="mt-4 flex flex-wrap items-end gap-2">
          <label className="grid gap-1 text-sm">
            Reassign events from {deleting.title}
            <select
              value={replacement}
              onChange={(event) => setReplacement(event.target.value)}
            >
              <option value="">Choose a replacement</option>
              {rows
                .filter((row) => row.id !== deleting.id)
                .map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.title}
                  </option>
                ))}
            </select>
          </label>
          <button
            className="admin-button"
            disabled={!replacement}
            onClick={() => setConfirm(true)}
          >
            Reassign and delete
          </button>
          <button className="admin-button" onClick={() => setDeleting(null)}>
            Cancel
          </button>
        </div>
      )}
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`Delete ${deleting?.title ?? titles[kind]}?`}
        description="This permanently removes the selected record. Any selected category reassignment is applied first."
        onConfirm={() => {
          if (deleting)
            run(
              () =>
                deleteResource({
                  type: kind,
                  id: deleting.id,
                  reassign: replacement || undefined,
                }),
              () => {
                setDeleting(null);
                setEditing(null);
              },
            );
        }}
      />
    </section>
  );
}

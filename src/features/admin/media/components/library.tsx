"use client";

/* eslint-disable @next/next/no-img-element */
import * as Dialog from "@radix-ui/react-dialog";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import {
  bulkImages,
  deleteImages,
  editImage,
  replaceImage,
} from "../actions/media";
import { deliveryUrl } from "../schemas/delivery";
import type { library } from "../services/library";
import { ConfirmDialog } from "../../shared/confirm-dialog";
import { EmptyState } from "../../shared/ui";
import { ImageUploader } from "./uploader";

type Data = Awaited<ReturnType<typeof library>>;
type ImageRow = Data["images"][number];

export function MediaLibrary({
  data,
  editable,
  openUpload,
  imageId,
}: {
  data: Data;
  editable: boolean;
  openUpload: boolean;
  imageId?: string;
}) {
  const router = useRouter();
  const [upload, setUpload] = useState(openUpload);
  const [assignment, setAssignment] = useState(
    data.filter.event === "unassigned" ? "" : (data.filter.event ?? ""),
  );
  const [layout, setLayout] = useState("grid");
  const [selected, setSelected] = useState<string[]>([]);
  const [detail, setDetail] = useState<string | null>(imageId ?? null);
  const [action, setAction] = useState("move");
  const [value, setValue] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  const drag = useRef<string | null>(null);
  const current = data.images.find((image) => image.id === detail);
  const eventOptions = data.events.map((event) => (
    <option key={event.id} value={event.id}>
      {event.title}
    </option>
  ));
  const canOrder =
    editable &&
    Boolean(data.filter.event && data.filter.event !== "unassigned") &&
    data.total === data.images.length &&
    !data.filter.q &&
    !data.filter.tag &&
    !data.filter.category &&
    !data.filter.from &&
    !data.filter.to &&
    !data.filter.orientation;

  function run(fn: () => Promise<{ success: boolean; error?: string }>) {
    start(async () => {
      const result = await fn();
      if (result.success) {
        toast.success("Media updated.");
        setSelected([]);
      } else toast.error(result.error ?? "Could not update media.");
      router.refresh();
    });
  }

  function reorder(id: string, index: number) {
    const ids = data.images.map((image) => image.id);
    const previous = ids.indexOf(id);
    if (
      !canOrder ||
      previous < 0 ||
      index < 0 ||
      index >= ids.length ||
      previous === index
    )
      return;
    ids.splice(previous, 1);
    ids.splice(index, 0, id);
    run(() => bulkImages({ ids, action: "order", value: "" }));
  }

  function save(image: ImageRow, form: FormData) {
    run(() =>
      editImage({
        id: image.id,
        caption: form.get("caption"),
        altText: form.get("altText"),
        tags: form.get("tags"),
        eventId: form.get("eventId"),
        cover: form.has("cover"),
        order: form.get("order"),
        transform: form.get("transform"),
      }),
    );
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        {editable && (
          <button
            className="admin-primary"
            aria-expanded={upload}
            onClick={() => setUpload(!upload)}
          >
            {upload ? "Close uploader" : "Upload images"}
          </button>
        )}
        <button
          className="admin-button"
          aria-pressed={layout === "grid"}
          onClick={() => setLayout("grid")}
        >
          Grid
        </button>
        <button
          className="admin-button"
          aria-pressed={layout === "list"}
          onClick={() => setLayout("list")}
        >
          List
        </button>
        <span className="ml-auto self-center text-sm text-[var(--admin-muted)]">
          {data.total} images · {(data.storage / 1_048_576).toFixed(1)} MB
          stored
        </span>
      </div>
      {upload && editable && (
        <section className="admin-card mb-5 grid gap-4 p-5">
          <h2 className="font-semibold">Upload images</h2>
          <label className="grid max-w-xs gap-1 text-sm">
            Assign to event
            <select
              value={assignment}
              onChange={(event) => setAssignment(event.target.value)}
            >
              <option value="">Unassigned</option>
              {eventOptions}
            </select>
          </label>
          <ImageUploader
            eventId={assignment}
            onComplete={() => router.refresh()}
          />
        </section>
      )}
      {selected.length > 0 && (
        <div className="admin-card mb-4 flex flex-wrap items-center gap-2 p-3 text-sm">
          <span>{selected.length} selected</span>
          <select
            aria-label="Media bulk action"
            value={action}
            onChange={(event) => {
              setAction(event.target.value);
              setValue("");
            }}
          >
            <option value="move">Move to event</option>
            <option value="tag">Add tags</option>
            <option value="delete">Delete</option>
          </select>
          {action === "move" && (
            <select
              aria-label="Destination event"
              value={value}
              onChange={(event) => setValue(event.target.value)}
            >
              <option value="">Unassigned</option>
              {eventOptions}
            </select>
          )}
          {action === "tag" && (
            <input
              aria-label="Tags to add"
              placeholder="Tags, comma-separated"
              value={value}
              onChange={(event) => setValue(event.target.value)}
            />
          )}
          <button
            className="admin-button"
            disabled={pending}
            onClick={() =>
              action === "delete"
                ? setConfirm(true)
                : run(() => bulkImages({ ids: selected, action, value }))
            }
          >
            Apply
          </button>
          <button className="admin-button" onClick={() => setSelected([])}>
            Clear selection
          </button>
        </div>
      )}
      {data.images.length ? (
        <ul
          className={
            layout === "grid"
              ? "columns-2 gap-4 lg:columns-3 2xl:columns-4"
              : "grid gap-2"
          }
        >
          {data.images.map((image, index) => (
            <motion.li
              layout
              key={image.id}
              className={`admin-card mb-4 break-inside-avoid overflow-hidden ${layout === "list" ? "flex items-center gap-3" : ""}`}
              draggable={canOrder}
              onDragStart={() => {
                drag.current = image.id;
              }}
              onDragEnd={() => {
                drag.current = null;
              }}
              onDragOver={(event) => {
                if (canOrder) event.preventDefault();
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (drag.current) reorder(drag.current, index);
                drag.current = null;
              }}
            >
              <button
                type="button"
                className={
                  layout === "list" ? "size-20 shrink-0" : "block w-full"
                }
                aria-label={`View ${image.caption || image.filename || "image"}`}
                onClick={() => setDetail(image.id)}
              >
                <img
                  src={deliveryUrl(image)}
                  alt={image.altText}
                  loading="lazy"
                  width={image.width}
                  height={image.height}
                  style={
                    image.blurDataURL
                      ? {
                          backgroundImage: `url(${image.blurDataURL})`,
                          backgroundSize: "cover",
                        }
                      : undefined
                  }
                  className={
                    layout === "list"
                      ? "size-full object-cover"
                      : "h-auto w-full bg-[var(--admin-bg)]"
                  }
                />
              </button>
              <div className="min-w-0 flex-1 p-3 text-sm">
                {editable ? (
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selected.includes(image.id)}
                      onChange={(event) =>
                        setSelected((ids) =>
                          event.target.checked
                            ? [...ids, image.id]
                            : ids.filter((id) => id !== image.id),
                        )
                      }
                    />
                    <span className="truncate">
                      {image.caption || image.filename || "Untitled image"}
                    </span>
                  </label>
                ) : (
                  <p>{image.caption || image.filename || "Untitled image"}</p>
                )}
                <p className="mt-1 text-xs text-[var(--admin-muted)]">
                  {image.event?.title ?? "Unused"}
                  {image.duplicate && " · Duplicate"}
                  {image.isCover && " · Cover"}
                </p>
                {canOrder && (
                  <div className="mt-2 flex gap-1">
                    <button
                      className="admin-button"
                      disabled={index === 0 || pending}
                      onClick={() => reorder(image.id, index - 1)}
                      aria-label={`Move image ${index + 1} earlier`}
                    >
                      ↑
                    </button>
                    <button
                      className="admin-button"
                      disabled={index === data.images.length - 1 || pending}
                      onClick={() => reorder(image.id, index + 1)}
                      aria-label={`Move image ${index + 1} later`}
                    >
                      ↓
                    </button>
                  </div>
                )}
              </div>
            </motion.li>
          ))}
        </ul>
      ) : (
        <EmptyState>No images match these filters.</EmptyState>
      )}
      <Dialog.Root
        open={Boolean(current)}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
          <Dialog.Content
            data-theme="system"
            className="admin-ui fixed inset-y-0 right-0 z-50 w-[min(100vw,35rem)] overflow-auto p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <Dialog.Title className="text-xl font-semibold">
                Image details
              </Dialog.Title>
              <Dialog.Close className="admin-button">Close</Dialog.Close>
            </div>
            <Dialog.Description className="sr-only">
              Preview and manage selected media.
            </Dialog.Description>
            {current && (
              <>
                <img
                  src={deliveryUrl(current)}
                  alt={current.altText}
                  className="max-h-80 w-full rounded-xl object-contain"
                />
                <p className="my-3 text-sm">
                  {current.width} × {current.height} ·{" "}
                  {current.format.toUpperCase() || "Image"} ·{" "}
                  {(current.bytes / 1024).toFixed(0)} KB
                </p>
                {current.metadata &&
                  typeof current.metadata === "object" &&
                  !Array.isArray(current.metadata) &&
                  Object.keys(current.metadata).length > 0 && (
                    <details className="mb-3 text-sm">
                      <summary>Camera metadata (EXIF)</summary>
                      <dl className="mt-2 grid grid-cols-2 gap-1">
                        {Object.entries(current.metadata).map(
                          ([key, value]) => (
                            <div key={key}>
                              <dt className="font-medium">{key}</dt>
                              <dd>{String(value)}</dd>
                            </div>
                          ),
                        )}
                      </dl>
                    </details>
                  )}
                <div className="mb-4 flex flex-wrap gap-2">
                  <button
                    className="admin-button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(
                          deliveryUrl(current),
                        );
                        toast.success("URL copied.");
                      } catch {
                        toast.error("Could not access the clipboard.");
                      }
                    }}
                  >
                    Copy URL
                  </button>
                  <a
                    className="admin-button"
                    href={
                      current.url.includes("res.cloudinary.com")
                        ? current.url.replace(
                            "/image/upload/",
                            "/image/upload/fl_attachment/",
                          )
                        : current.url
                    }
                    target="_blank"
                    rel="noreferrer"
                    download
                  >
                    Download original
                  </a>
                </div>
                <form
                  key={current.id + current.updatedAt.toISOString()}
                  action={(form) => save(current, form)}
                >
                  <fieldset
                    disabled={!editable || pending}
                    className="grid gap-3"
                  >
                    <label className="grid gap-1 text-sm">
                      Caption
                      <input name="caption" defaultValue={current.caption} />
                    </label>
                    <label className="grid gap-1 text-sm">
                      Alt text
                      <input name="altText" defaultValue={current.altText} />
                    </label>
                    <label className="grid gap-1 text-sm">
                      Tags
                      <input
                        name="tags"
                        defaultValue={current.tags
                          .map((tag) => tag.name)
                          .join(", ")}
                      />
                    </label>
                    <label className="grid gap-1 text-sm">
                      Event
                      <select
                        name="eventId"
                        defaultValue={current.eventId ?? ""}
                      >
                        <option value="">Unassigned</option>
                        {eventOptions}
                      </select>
                    </label>
                    <label className="grid gap-1 text-sm">
                      Order
                      <input
                        type="number"
                        name="order"
                        min={0}
                        defaultValue={current.order}
                      />
                    </label>
                    <label className="flex gap-2 text-sm">
                      <input
                        type="checkbox"
                        name="cover"
                        defaultChecked={current.isCover}
                      />
                      Use as event cover
                    </label>
                    <label className="grid gap-1 text-sm">
                      Transformation
                      <select
                        name="transform"
                        defaultValue={current.transforms}
                      >
                        <option value="">Original</option>
                        <option value="a_90">Rotate 90°</option>
                        <option value="a_180">Rotate 180°</option>
                        <option value="a_270">Rotate 270°</option>
                        <option value="c_fill,g_auto,w_1200,h_800">
                          Crop around subject
                        </option>
                        <option value="c_fill,g_face,w_1200,h_800">
                          Crop around faces
                        </option>
                      </select>
                    </label>
                    {editable && (
                      <button className="admin-primary justify-self-start">
                        Save image
                      </button>
                    )}
                  </fieldset>
                </form>
                {editable && (
                  <details className="mt-4">
                    <summary className="cursor-pointer text-sm font-medium">
                      Replace image file
                    </summary>
                    <p className="my-2 text-sm text-[var(--admin-muted)]">
                      The previous file stays in the library as an unused image.
                    </p>
                    <ImageUploader
                      eventId={current.eventId ?? ""}
                      single
                      onComplete={(id) =>
                        run(() =>
                          replaceImage({
                            originalId: current.id,
                            replacementId: id,
                          }),
                        )
                      }
                    />
                  </details>
                )}
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Permanently delete images?"
        description="The selected images will be deleted from the media library and Cloudinary."
        onConfirm={() => run(() => deleteImages(selected))}
      />
    </>
  );
}

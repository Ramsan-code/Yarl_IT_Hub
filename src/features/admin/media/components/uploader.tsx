"use client";

import { useMutation } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { registerImage } from "../actions/media";
import { maxImageBytes } from "../schemas/media";

type Ticket = {
  params: Record<string, string | number | boolean> & { public_id: string };
  signature: string;
  cloudName: string;
  apiKey: string;
  receipt: string;
};
type Upload = {
  id: string;
  file: File;
  progress: number;
  state: "queued" | "uploading" | "done" | "failed" | "canceled";
  error?: string;
};

async function compress(file: File) {
  if (!/\.(jpe?g|webp)$/i.test(file.name) || file.size < 1_000_000) return file;
  try {
    const bitmap = await createImageBitmap(file);
    try {
      const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas
        .getContext("2d")
        ?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const result = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, file.type, 0.85),
      );
      return result && result.size < file.size ? result : file;
    } finally {
      bitmap.close();
    }
  } catch {
    return file;
  }
}

export function ImageUploader({
  eventId,
  onComplete,
  single,
}: {
  eventId: string;
  onComplete: (id: string) => void;
  single?: boolean;
}) {
  const { mutateAsync: register } = useMutation({ mutationFn: registerImage });
  const [uploads, setUploads] = useState<Upload[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const requests = useRef(
    new Map<string, { controller: AbortController; xhr?: XMLHttpRequest }>(),
  );
  const receipts = useRef(
    new Map<string, { ticket: Ticket; eventId: string }>(),
  );
  const update = (id: string, data: Partial<Upload>) =>
    setUploads((items) =>
      items.map((item) => (item.id === id ? { ...item, ...data } : item)),
    );

  async function send(item: Upload) {
    const request: { controller: AbortController; xhr?: XMLHttpRequest } = {
      controller: new AbortController(),
    };
    requests.current.set(item.id, request);
    update(item.id, { state: "uploading", error: undefined });
    try {
      let registration = receipts.current.get(item.id);
      if (!registration) {
        const blob = await compress(item.file);
        const response = await fetch("/api/upload/signature", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventId, bytes: blob.size }),
          signal: request.controller.signal,
        });
        const payload = await response.json();
        if (!response.ok)
          throw new Error(payload.error ?? "Could not authorize upload.");
        const ticket: Ticket = payload;
        const form = new FormData();
        form.append("file", blob, item.file.name);
        for (const [key, value] of Object.entries(ticket.params))
          form.append(key, String(value));
        form.append("signature", ticket.signature);
        form.append("api_key", ticket.apiKey);
        await new Promise<void>((resolve, reject) => {
          if (request.controller.signal.aborted) {
            reject(new Error("Canceled"));
            return;
          }
          const xhr = new XMLHttpRequest();
          request.xhr = xhr;
          xhr.open(
            "POST",
            `https://api.cloudinary.com/v1_1/${encodeURIComponent(ticket.cloudName)}/image/upload`,
          );
          xhr.upload.onprogress = (event) => {
            if (event.lengthComputable)
              update(item.id, {
                progress: Math.min(
                  99,
                  Math.round((event.loaded / event.total) * 100),
                ),
              });
          };
          xhr.onload = () =>
            xhr.status >= 200 && xhr.status < 300
              ? resolve()
              : reject(new Error("Cloudinary rejected the upload."));
          xhr.onerror = () =>
            reject(new Error("The upload connection failed."));
          xhr.onabort = () => reject(new Error("Canceled"));
          xhr.send(form);
        });
        registration = { ticket, eventId };
        receipts.current.set(item.id, registration);
      }
      const { ticket } = registration;
      const result = await register({
        publicId: ticket.params.public_id,
        eventId: registration.eventId,
        receipt: ticket.receipt,
        filename: item.file.name,
      });
      if (!result.success) {
        if (result.error.includes("expired")) receipts.current.delete(item.id);
        throw new Error(result.error);
      }
      receipts.current.delete(item.id);
      update(item.id, { state: "done", progress: 100 });
      if (result.data.duplicate)
        toast.warning("Image uploaded. A duplicate was detected.");
      onComplete(result.data.id);
    } catch (error) {
      update(item.id, {
        state: request.controller.signal.aborted ? "canceled" : "failed",
        error: error instanceof Error ? error.message : "Upload failed.",
      });
    } finally {
      requests.current.delete(item.id);
    }
  }

  function add(files: File[]) {
    const items: Upload[] = [];
    for (const file of files.slice(0, single ? 1 : 20)) {
      if (
        !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name) ||
        file.size <= 0 ||
        file.size > maxImageBytes
      ) {
        toast.error(`${file.name} must be a supported image under 10 MB.`);
      } else
        items.push({
          id: crypto.randomUUID(),
          file,
          progress: 0,
          state: "queued",
        });
    }
    setUploads((old) => [...old, ...items]);
    void (async () => {
      for (const item of items) await send(item);
    })();
  }

  return (
    <div className="grid gap-3">
      <div
        className="rounded-xl border-2 border-dashed border-[var(--admin-line)] p-6 text-center"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          add(Array.from(event.dataTransfer.files));
        }}
        onPaste={(event) => {
          const files = Array.from(event.clipboardData.files).map((file) =>
            /\./.test(file.name)
              ? file
              : new File([file], "clipboard.png", { type: file.type }),
          );
          if (files.length) {
            event.preventDefault();
            add(files);
          }
        }}
      >
        <input
          ref={input}
          className="sr-only"
          type="file"
          aria-label="Choose image files"
          accept=".jpg,.jpeg,.png,.webp,.heic,.heif"
          multiple={!single}
          onChange={(event) => {
            add(Array.from(event.target.files ?? []));
            event.target.value = "";
          }}
        />
        <button
          className="admin-button"
          type="button"
          onClick={() => input.current?.click()}
        >
          Choose files
        </button>
        <p className="mt-2 text-sm text-[var(--admin-muted)]">
          Drop or paste JPG, PNG, WebP, or HEIC images here. Up to 10 MB each.
        </p>
      </div>
      <ul className="grid gap-2" aria-live="polite">
        {uploads.map((item) => (
          <li
            key={item.id}
            className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--admin-line)] p-3 text-sm"
          >
            <span className="mr-auto break-all">
              {item.file.name} · {item.state}
            </span>
            {item.state === "uploading" && (
              <>
                <progress
                  aria-label={`${item.file.name} progress`}
                  max={100}
                  value={item.progress}
                />
                <button
                  className="admin-button"
                  type="button"
                  onClick={() => {
                    const request = requests.current.get(item.id);
                    request?.controller.abort();
                    request?.xhr?.abort();
                  }}
                >
                  Cancel
                </button>
              </>
            )}
            {["failed", "canceled"].includes(item.state) && (
              <>
                <span>{item.error}</span>
                <button
                  type="button"
                  className="admin-button"
                  onClick={() => void send(item)}
                >
                  Retry
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

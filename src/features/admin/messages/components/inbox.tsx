"use client";

import type { Message } from "@prisma/client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { updateMessages } from "../actions/messages";
import { messageStatus } from "../schemas/message";
import { EmptyState } from "../../shared/ui";

export function Inbox({
  messages,
  editable,
}: {
  messages: Message[];
  editable: boolean;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [view, setView] = useState<string>();
  const [pending, start] = useTransition();
  const current = messages.find((message) => message.id === view);

  function move(ids: string[], status: FormDataEntryValue | null) {
    start(async () => {
      const result = await updateMessages({ ids, status });
      if (result.success) {
        setSelected([]);
        toast.success("Messages updated.");
        router.refresh();
      } else toast.error(result.error);
    });
  }

  if (!messages.length)
    return <EmptyState>No messages in this view.</EmptyState>;
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
      <section className="admin-card p-4">
        {editable && (
          <form
            className="mb-3 flex flex-wrap gap-2"
            action={(form) => move(selected, form.get("status"))}
          >
            <select name="status" aria-label="Change selected message status">
              {messageStatus.options.map((status) => (
                <option key={status} value={status}>
                  {status.toLowerCase()}
                </option>
              ))}
            </select>
            <button
              className="admin-button"
              disabled={!selected.length || pending}
            >
              Move selected
            </button>
          </form>
        )}
        <ul className="divide-y divide-[var(--admin-line)]">
          {messages.map((message) => (
            <li key={message.id} className="flex items-center gap-3 py-3">
              {editable && (
                <input
                  type="checkbox"
                  aria-label={`Select message from ${message.name}`}
                  checked={selected.includes(message.id)}
                  onChange={(event) =>
                    setSelected((ids) =>
                      event.target.checked
                        ? [...ids, message.id]
                        : ids.filter((id) => id !== message.id),
                    )
                  }
                />
              )}
              <button
                className="min-w-0 flex-1 text-left"
                onClick={() => setView(message.id)}
                aria-pressed={view === message.id}
              >
                <strong>{message.name}</strong>
                <span className="ml-2 text-xs text-[var(--admin-muted)]">
                  {message.createdAt.toISOString().slice(0, 10)}
                </span>
                <p className="truncate text-sm text-[var(--admin-muted)]">
                  {message.body}
                </p>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section className="admin-card p-5">
        {current ? (
          <>
            <h2 className="text-xl font-semibold">{current.name}</h2>
            <p className="mt-1 break-all text-sm text-[var(--admin-muted)]">
              {current.email} · {current.status.toLowerCase()}
            </p>
            <p className="my-5 whitespace-pre-wrap break-words">
              {current.body}
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                className="admin-primary"
                href={`mailto:${encodeURIComponent(current.email)}?subject=${encodeURIComponent("Re: Volunteer Works inquiry")}`}
              >
                Reply via email
              </a>
              {editable && current.status === "UNREAD" && (
                <button
                  className="admin-button"
                  disabled={pending}
                  onClick={() => move([current.id], "READ")}
                >
                  Mark as read
                </button>
              )}
            </div>
          </>
        ) : (
          <EmptyState>Select a message to read it.</EmptyState>
        )}
      </section>
    </div>
  );
}

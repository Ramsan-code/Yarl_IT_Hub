"use client";

import { useActionState } from "react";
import { submitContact } from "../actions/messages";

export function ContactForm() {
  const [state, action, pending] = useActionState(submitContact, {
    message: "",
    success: false,
  });
  return (
    <form
      action={action}
      className="grid gap-5 rounded-[28px] border border-[var(--line)] bg-white p-6 shadow-sm md:grid-cols-2 md:p-8"
    >
      <label className="grid gap-2 text-sm font-semibold">
        Name
        <input
          className="rounded-xl border border-[var(--line)] px-4 py-3 font-normal"
          name="name"
          required
          minLength={2}
          maxLength={100}
        />
      </label>
      <label className="grid gap-2 text-sm font-semibold">
        Email
        <input
          className="rounded-xl border border-[var(--line)] px-4 py-3 font-normal"
          name="email"
          type="email"
          required
          maxLength={254}
        />
      </label>
      <label className="hidden" aria-hidden="true">
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <label className="grid gap-2 text-sm font-semibold md:col-span-2">
        Message
        <textarea
          className="min-h-36 rounded-xl border border-[var(--line)] px-4 py-3 font-normal"
          name="message"
          minLength={10}
          maxLength={5000}
          required
        />
      </label>
      <button
        disabled={pending}
        className="rounded-full bg-[#17332d] px-6 py-4 text-sm font-semibold text-white md:col-span-2 md:justify-self-start"
      >
        {pending ? "Sending…" : "Send message"}
      </button>
      {state.message && (
        <p
          role={state.success ? "status" : "alert"}
          className="text-sm md:col-span-2"
        >
          {state.message}
        </p>
      )}
    </form>
  );
}

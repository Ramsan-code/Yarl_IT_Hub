"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { acceptInvite } from "@/features/admin/settings/actions/settings";

export function InviteForm({ token }: { token: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <form
      className="mt-5 grid gap-4"
      action={(form) =>
        start(async () => {
          const result = await acceptInvite({
            token,
            name: form.get("name"),
            password: form.get("password"),
          });
          if (result.success) router.replace("/login");
          else setError(result.error);
        })
      }
    >
      <label className="grid gap-1 text-sm">
        Name
        <input className="rounded-lg border px-3 py-2" name="name" required />
      </label>
      <label className="grid gap-1 text-sm">
        Password
        <input
          className="rounded-lg border px-3 py-2"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={12}
          required
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <button
        disabled={pending}
        className="rounded-lg bg-[#21654e] px-4 py-2 text-white"
      >
        Activate account
      </button>
    </form>
  );
}

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { AdminRole, UserStatus } from "@prisma/client";
import { roleSchema } from "../schemas/settings";
import {
  beginTotp,
  changePassword,
  changeTotp,
  changeUser,
  clearGallery,
  inviteUser,
  revokeSessions,
  saveSettings,
} from "../actions/settings";
import { ConfirmDialog } from "../../shared/confirm-dialog";

type Panel = "general" | "appearance" | "seo" | "social";
export const panelFields: Record<
  Panel,
  { name: string; label: string; type?: string; default?: string }[]
> = {
  general: [
    { name: "title", label: "Site title", default: "Yarl Volunteer Works" },
    {
      name: "tagline",
      label: "Tagline",
      default: "Community action, captured.",
    },
    { name: "logo", label: "Logo URL", type: "url" },
  ],
  appearance: [
    {
      name: "accent",
      label: "Accent color",
      type: "color",
      default: "#21654e",
    },
    {
      name: "theme",
      label: "Default dashboard theme",
      type: "theme",
      default: "system",
    },
  ],
  seo: [
    { name: "title", label: "Default page title" },
    { name: "description", label: "Default description", type: "textarea" },
    { name: "image", label: "Default social image URL", type: "url" },
  ],
  social: [
    { name: "instagram", label: "Instagram", type: "url" },
    { name: "facebook", label: "Facebook", type: "url" },
    { name: "linkedin", label: "LinkedIn", type: "url" },
    { name: "youtube", label: "YouTube", type: "url" },
  ],
};

export function SettingsForm({
  tab,
  values,
  editable,
}: {
  tab: Panel;
  values: Record<string, string>;
  editable: boolean;
}) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <form
      className="admin-card max-w-2xl p-5"
      action={(form) =>
        start(async () => {
          const result = await saveSettings({
            tab,
            fields: Object.fromEntries(form),
          });
          if (result.success) {
            toast.success("Settings saved.");
            router.refresh();
          } else toast.error(result.error);
        })
      }
    >
      <fieldset disabled={pending || !editable} className="grid gap-4">
        {panelFields[tab].map((field) => {
          const value = values[field.name] ?? field.default ?? "";
          return (
            <label key={field.name} className="grid gap-1 text-sm">
              {field.label}
              {field.type === "theme" ? (
                <select name={field.name} defaultValue={value}>
                  <option value="system">System</option>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              ) : field.type === "textarea" ? (
                <textarea name={field.name} defaultValue={value} rows={3} />
              ) : (
                <input
                  name={field.name}
                  type={field.type ?? "text"}
                  defaultValue={value}
                  className={field.type === "color" ? "h-12 w-20" : ""}
                />
              )}
            </label>
          );
        })}
        {editable && (
          <button className="admin-primary justify-self-start">
            Save settings
          </button>
        )}
      </fieldset>
    </form>
  );
}

export function UsersPanel({
  users,
  currentId,
}: {
  users: {
    id: string;
    email: string | null;
    name: string | null;
    role: AdminRole;
    status: UserStatus;
  }[];
  currentId: string;
}) {
  const [pending, start] = useTransition();
  const [invitation, setInvitation] = useState("");
  const router = useRouter();
  const options = roleSchema.options.map((role) => (
    <option value={role} key={role}>
      {role.replaceAll("_", " ").toLowerCase()}
    </option>
  ));

  return (
    <div className="grid gap-4">
      <section className="admin-card p-5">
        <h2 className="font-semibold">Invite a user</h2>
        <form
          className="mt-3 flex flex-wrap items-end gap-2"
          action={(form) =>
            start(async () => {
              const result = await inviteUser(Object.fromEntries(form));
              if (result.success) {
                setInvitation(
                  new URL(result.data.path, window.location.origin).href,
                );
                router.refresh();
              } else toast.error(result.error);
            })
          }
        >
          <label className="grid gap-1 text-sm">
            Email
            <input type="email" name="email" required />
          </label>
          <label className="grid gap-1 text-sm">
            Role
            <select name="role" defaultValue="VIEWER">
              {options}
            </select>
          </label>
          <button className="admin-primary" disabled={pending}>
            Create invitation
          </button>
        </form>
        {invitation && (
          <div className="mt-4 grid gap-2">
            <label className="grid gap-1 text-sm">
              Invitation URL (expires in 48 hours)
              <input
                readOnly
                value={invitation}
                onFocus={(event) => event.target.select()}
              />
            </label>
            <button
              className="admin-button justify-self-start"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(invitation);
                  toast.success("Invitation copied.");
                } catch {
                  toast.error("Select and copy the invitation URL.");
                }
              }}
            >
              Copy link
            </button>
          </div>
        )}
      </section>
      <section className="admin-card p-5">
        <h2 className="mb-2 font-semibold">User access</h2>
        <ul className="divide-y divide-[var(--admin-line)]">
          {users.map((user) => (
            <li
              key={user.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div>
                <p className="font-medium">
                  {user.name ?? user.email}
                  {user.id === currentId && " (you)"}
                </p>
                <p className="text-xs text-[var(--admin-muted)]">
                  {user.email} · {user.status.toLowerCase()}
                </p>
              </div>
              {user.id !== currentId && (
                <form
                  key={`${user.role}:${user.status}`}
                  className="flex flex-wrap gap-2"
                  action={(form) =>
                    start(async () => {
                      const result = await changeUser({
                        ...Object.fromEntries(form),
                        id: user.id,
                      });
                      if (result.success) {
                        toast.success("User access updated.");
                        router.refresh();
                      } else toast.error(result.error);
                    })
                  }
                >
                  <select
                    aria-label={`Role for ${user.email}`}
                    name="role"
                    defaultValue={user.role}
                  >
                    {options}
                  </select>
                  <select
                    aria-label={`Status for ${user.email}`}
                    name="status"
                    defaultValue={user.status}
                  >
                    {user.status === "INVITED" ? (
                      <option value="INVITED">Invited</option>
                    ) : (
                      <>
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                      </>
                    )}
                  </select>
                  <button className="admin-button" disabled={pending}>
                    Update access
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function CurrentPassword() {
  return (
    <label className="grid gap-1 text-sm">
      Current password
      <input
        name="current"
        type="password"
        autoComplete="current-password"
        required
      />
    </label>
  );
}
function Code({ required = false }: { required?: boolean }) {
  return (
    <label className="grid gap-1 text-sm">
      Authenticator code
      <input
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        required={required}
      />
    </label>
  );
}

export function SecurityPanel({
  hasPassword,
  totp,
  email,
}: {
  hasPassword: boolean;
  totp: boolean;
  email: string;
}) {
  const [pending, start] = useTransition();
  const [enrollment, setEnrollment] = useState<{
    secret: string;
    ticket: string;
  }>();
  const [confirm, setConfirm] = useState(false);

  function run(action: () => Promise<{ success: boolean; error?: string }>) {
    start(async () => {
      const result = await action();
      if (result.success) window.location.assign("/login");
      else toast.error(result.error ?? "Security change failed.");
    });
  }

  return (
    <div className="grid max-w-2xl gap-4">
      {hasPassword && (
        <section className="admin-card grid gap-3 p-5">
          <h2 className="font-semibold">Change password</h2>
          <form
            className="grid gap-3"
            action={(form) =>
              run(() =>
                changePassword({ code: "", ...Object.fromEntries(form) }),
              )
            }
          >
            <CurrentPassword />
            <label className="grid gap-1 text-sm">
              New password
              <input
                type="password"
                name="password"
                autoComplete="new-password"
                minLength={12}
                required
              />
            </label>
            {totp && <Code required />}
            <button
              className="admin-primary justify-self-start"
              disabled={pending}
            >
              Change password
            </button>
          </form>
        </section>
      )}
      <section className="admin-card grid gap-3 p-5">
        <h2 className="font-semibold">Two-factor authentication</h2>
        <p className="text-sm">
          {totp
            ? "Authenticator is enabled for password sign-in."
            : "Add a six-digit code from an authenticator app to password sign-in."}
        </p>
        {!totp && !enrollment && hasPassword && (
          <button
            className="admin-button justify-self-start"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const result = await beginTotp();
                if (result.success) setEnrollment(result.data);
                else toast.error(result.error);
              })
            }
          >
            Set up authenticator
          </button>
        )}
        {enrollment && (
          <div className="grid gap-2 text-sm">
            <p>
              Add a time-based account in your authenticator app for {email},
              then enter this setup key.
            </p>
            <code className="select-all break-all rounded bg-[var(--admin-bg)] p-2">
              {enrollment.secret}
            </code>
            <a
              className="admin-button justify-self-start"
              href={`otpauth://totp/${encodeURIComponent(`Volunteer Works:${email}`)}?secret=${enrollment.secret}&issuer=Volunteer%20Works`}
            >
              Open authenticator
            </a>
          </div>
        )}
        {(totp || enrollment) && (
          <form
            className="grid gap-3"
            action={(form) =>
              run(() =>
                changeTotp({
                  ...Object.fromEntries(form),
                  ticket: enrollment?.ticket,
                }),
              )
            }
          >
            <CurrentPassword />
            <Code required />
            <button
              className="admin-primary justify-self-start"
              disabled={pending}
            >
              {totp ? "Disable authenticator" : "Enable authenticator"}
            </button>
          </form>
        )}
      </section>
      <section className="admin-card grid gap-3 p-5">
        <h2 className="font-semibold">Sessions</h2>
        <p className="text-sm">
          Sessions expire after eight hours. Revoking sessions includes this
          device.
        </p>
        <button
          className="admin-button justify-self-start"
          disabled={pending}
          onClick={() => setConfirm(true)}
        >
          Sign out all devices
        </button>
      </section>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Sign out all devices?"
        description="All current sessions for this account will end."
        onConfirm={() => run(revokeSessions)}
      />
    </div>
  );
}

export function DangerPanel({ totp }: { totp: boolean }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <div className="grid max-w-2xl gap-4">
      <section className="admin-card p-5">
        <h2 className="font-semibold">Export data</h2>
        <div className="mt-3 flex gap-2">
          <a href="/admin/settings/export" className="admin-button">
            Download JSON
          </a>
          <a href="/admin/settings/export?format=csv" className="admin-button">
            Download CSV
          </a>
        </div>
      </section>
      <section className="admin-card border-red-500/60 p-5">
        <h2 className="font-semibold">Delete all gallery data</h2>
        <p className="my-3 text-sm">
          Permanently deletes events, images, categories, tags, testimonials,
          team profiles, messages, analytics, and site settings. Admin accounts
          and audit history are retained for recovery and accountability.
        </p>
        <form
          className="grid gap-3"
          action={(form) =>
            start(async () => {
              const result = await clearGallery({
                code: "",
                ...Object.fromEntries(form),
                password: form.get("current"),
              });
              if (result.success) {
                toast.success("Gallery data deleted.");
                router.refresh();
              } else toast.error(result.error);
            })
          }
        >
          <label className="grid gap-1 text-sm">
            Type DELETE ALL GALLERY DATA
            <input name="confirmation" autoComplete="off" required />
          </label>
          <CurrentPassword />
          {totp && <Code required />}
          <button
            className="admin-button justify-self-start text-red-600"
            disabled={pending}
          >
            {pending ? "Deleting…" : "Permanently delete gallery data"}
          </button>
        </form>
      </section>
    </div>
  );
}

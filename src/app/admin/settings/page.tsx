import { cloudStorage } from "@/features/admin/media/services/storage";
import { StorageMeter } from "@/features/admin/media/components/storage-meter";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/features/admin/shared/permissions";
import { PageHeader } from "@/features/admin/shared/ui";
import {
  DangerPanel,
  SecurityPanel,
  SettingsForm,
  UsersPanel,
} from "@/features/admin/settings/components/panels";
import { settingTab } from "@/features/admin/settings/schemas/settings";

const labels = {
  general: "General",
  appearance: "Appearance",
  seo: "SEO defaults",
  social: "Social links",
  cloudinary: "Cloudinary",
  users: "Users and roles",
  security: "Security",
  danger: "Danger zone",
};

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const [user, params] = await Promise.all([requireAdminPage(), searchParams]);
  const tab = settingTab.catch("general").parse(params.tab);
  const editable = user.role === "SUPER_ADMIN";
  const personal = ["security", "danger"].includes(tab)
    ? await prisma.user.findUniqueOrThrow({
        where: { id: user.id },
        select: { passwordHash: true, totpSecret: true },
      })
    : null;
  let content;
  if (
    tab === "general" ||
    tab === "appearance" ||
    tab === "seo" ||
    tab === "social"
  ) {
    const value = (await prisma.setting.findUnique({ where: { key: tab } }))
      ?.value;
    const values =
      value && typeof value === "object" && !Array.isArray(value)
        ? Object.fromEntries(
            Object.entries(value).flatMap(([key, value]) =>
              typeof value === "string" ? [[key, value]] : [],
            ),
          )
        : {};
    content = <SettingsForm tab={tab} values={values} editable={editable} />;
  } else if (tab === "cloudinary") {
    const [usage, { _count, _sum }] = await Promise.all([
      cloudStorage(),
      prisma.image.aggregate({ _count: true, _sum: { bytes: true } }),
    ]);
    content = (
      <section className="admin-card max-w-2xl space-y-3 p-5">
        <h2 className="font-semibold">Cloudinary</h2>
        <p>
          {usage.status === "connected"
            ? "Connected"
            : usage.status === "missing"
              ? "Credentials missing"
              : "Unable to retrieve account usage"}
        </p>
        <StorageMeter usage={usage} />
        <p className="text-sm">
          {_count} library images · {((_sum.bytes ?? 0) / 1_048_576).toFixed(1)}{" "}
          MB of cataloged originals
        </p>
      </section>
    );
  } else if (tab === "security") {
    content = (
      <SecurityPanel
        hasPassword={Boolean(personal?.passwordHash)}
        totp={Boolean(personal?.totpSecret)}
        email={user.email ?? ""}
      />
    );
  } else if (!editable) {
    content = (
      <p className="admin-card p-5" role="alert">
        Super administrator access is required.
      </p>
    );
  } else if (tab === "users") {
    const users = await prisma.user.findMany({
      orderBy: { email: "asc" },
      select: { id: true, email: true, name: true, role: true, status: true },
    });
    content = <UsersPanel users={users} currentId={user.id} />;
  } else {
    content = <DangerPanel totp={Boolean(personal?.totpSecret)} />;
  }
  return (
    <>
      <PageHeader
        title="Settings"
        description="Configure the gallery and manage account access."
      />
      <nav aria-label="Settings sections" className="mb-5 flex flex-wrap gap-2">
        {settingTab.options
          .filter((key) => editable || (key !== "users" && key !== "danger"))
          .map((key) => (
            <Link
              key={key}
              href={`/admin/settings?tab=${key}`}
              aria-current={tab === key ? "page" : undefined}
              className={tab === key ? "admin-primary" : "admin-button"}
            >
              {labels[key]}
            </Link>
          ))}
      </nav>
      {content}
    </>
  );
}

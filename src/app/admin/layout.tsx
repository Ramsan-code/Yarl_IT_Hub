import { signOut } from "@/auth";
import { prisma } from "@/lib/prisma";
import { requireAdminPage, writers } from "@/features/admin/shared/permissions";
import { AdminProviders } from "@/features/admin/shared/providers";
import { AdminShell } from "@/features/admin/shared/shell";
import "./admin.css";

export const metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAdminPage();
  const [unread, appearance] = await Promise.all([
    prisma.message.count({ where: { status: "UNREAD" } }),
    prisma.setting.findUnique({ where: { key: "appearance" } }),
  ]);
  const value = appearance?.value;
  const theme =
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    typeof value.theme === "string"
      ? value.theme
      : "system";
  const accent =
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    typeof value.accent === "string" &&
    /^#[0-9a-f]{6}$/i.test(value.accent)
      ? value.accent
      : "#21654e";
  async function logout() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }
  return (
    <AdminProviders>
      <AdminShell
        name={user.name ?? user.email ?? "Administrator"}
        unread={unread}
        canEdit={writers.includes(user.role)}
        accent={accent}
        defaultTheme={theme}
        signOut={logout}
      >
        {children}
      </AdminShell>
    </AdminProviders>
  );
}

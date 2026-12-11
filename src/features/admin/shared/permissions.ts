import type { AdminRole } from "@prisma/client";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export const writers: AdminRole[] = ["EDITOR", "SUPER_ADMIN"];

export async function getAdmin() {
  const session = await auth();
  if (!session?.user.id) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      sessionVersion: true,
    },
  });
  return user?.status === "ACTIVE" &&
    user.sessionVersion === session.user.sessionVersion
    ? user
    : null;
}

export async function requireAdminPage() {
  const user = await getAdmin();
  if (!user) redirect("/login");
  return user;
}

export class AdminError extends Error {}

export async function requireRole(roles: AdminRole[]) {
  const user = await getAdmin();
  if (!user || !roles.includes(user.role))
    throw new AdminError("You do not have permission for this action.");
  return user;
}

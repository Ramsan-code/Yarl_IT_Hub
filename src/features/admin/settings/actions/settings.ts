"use server";

import { createHash, randomBytes } from "node:crypto";
import { compare, hash } from "bcryptjs";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { destroyCloudAsset } from "../../media/services/cloud";
import { AdminError, requireRole } from "../../shared/permissions";
import { mutate, type Result } from "../../shared/result";
import { audit, consumeLimit } from "../../shared/security";
import { identifier } from "../../events/schemas/event";
import {
  invitationToken,
  passwordSchema,
  roleSchema,
  settingSchemas,
} from "../schemas/settings";
import {
  createTotpSecret,
  decryptSecret,
  encryptSecret,
  verifyTotp,
} from "../services/totp";

const superAdmins = ["SUPER_ADMIN"] as const;
const roles = ["SUPER_ADMIN", "EDITOR", "VIEWER"] as const;
const passwordInput = z.string().min(1).max(72);
const codeInput = z.string().max(6);

export async function saveSettings(input: unknown) {
  const result = await mutate(
    "/admin/settings",
    async (db, actor) => {
      const { tab, fields } = z
        .object({
          tab: z.enum(["general", "appearance", "seo", "social"]),
          fields: z.unknown(),
        })
        .parse(input);
      const value = settingSchemas[tab].parse(fields);
      const before = await db.setting.findUnique({ where: { key: tab } });
      const after = await db.setting.upsert({
        where: { key: tab },
        create: { key: tab, value },
        update: { value },
      });
      await audit(
        db,
        actor,
        before ? "UPDATE" : "CREATE",
        "Setting",
        tab,
        before,
        after,
      );
      return tab;
    },
    [...superAdmins],
  );
  if (result.success) revalidatePath("/", "layout");
  return result;
}

export async function inviteUser(input: unknown) {
  return mutate(
    "/admin/settings",
    async (db, actor) => {
      const { email, role } = z
        .object({
          email: z.string().trim().toLowerCase().email().max(254),
          role: roleSchema,
        })
        .parse(input);
      const previous = await db.user.findUnique({
        where: { email },
        select: { id: true, email: true, role: true, status: true },
      });
      if (previous && previous.status !== "INVITED")
        throw new AdminError("This email already has an account.");
      const token = randomBytes(32).toString("hex");
      const fields = {
        role,
        inviteHash: createHash("sha256").update(token).digest("hex"),
        inviteExpiresAt: new Date(Date.now() + 48 * 60 * 60_000),
      };
      const user = await db.user.upsert({
        where: { email },
        create: { ...fields, email, status: "INVITED" },
        update: fields,
        select: { id: true, email: true, role: true, status: true },
      });
      await audit(
        db,
        actor,
        previous ? "UPDATE" : "CREATE",
        "User",
        user.id,
        previous,
        user,
      );
      return { path: `/invite?token=${token}` };
    },
    [...superAdmins],
  );
}

export async function acceptInvite(input: unknown): Promise<Result<string>> {
  const parsed = z
    .object({
      token: invitationToken,
      password: passwordSchema,
      name: z.string().trim().min(1).max(120),
    })
    .safeParse(input);
  if (!parsed.success)
    return { success: false, error: parsed.error.issues[0].message };
  try {
    const { token, password, name } = parsed.data;
    const inviteHash = createHash("sha256").update(token).digest("hex");
    if (!(await consumeLimit("invite", inviteHash, 8, 15)))
      return { success: false, error: "Try again later." };
    const record = await prisma.user.findFirst({
      where: {
        inviteHash,
        status: "INVITED",
        inviteExpiresAt: { gt: new Date() },
      },
      select: { id: true },
    });
    if (!record)
      return {
        success: false,
        error: "This invitation is invalid or expired.",
      };
    const passwordHash = await hash(password, 12);
    return await prisma.$transaction(async (db) => {
      const user = await db.user.update({
        where: {
          id: record.id,
          inviteHash,
          status: "INVITED",
          inviteExpiresAt: { gt: new Date() },
        },
        data: {
          passwordHash,
          name,
          status: "ACTIVE",
          inviteHash: null,
          inviteExpiresAt: null,
        },
        select: { id: true, name: true, status: true },
      });
      await audit(
        db,
        user.id,
        "UPDATE",
        "User",
        user.id,
        { status: "INVITED" },
        user,
      );
      return { success: true as const, data: user.id };
    });
  } catch {
    return { success: false, error: "This invitation could not be accepted." };
  }
}

export async function changeUser(input: unknown) {
  return mutate(
    "/admin/settings",
    async (db, actor) => {
      const { id, role, status } = z
        .object({
          id: identifier,
          role: roleSchema,
          status: z.enum(["ACTIVE", "INACTIVE", "INVITED"]),
        })
        .parse(input);
      if (id === actor)
        throw new AdminError(
          "Ask another super administrator to change your own role or access.",
        );
      await db.$queryRaw`SELECT pg_advisory_xact_lock(149731)::text`;
      const select = {
        id: true,
        role: true,
        status: true,
        email: true,
      } as const;
      const before = await db.user.findUniqueOrThrow({ where: { id }, select });
      if ((before.status === "INVITED") !== (status === "INVITED"))
        throw new AdminError(
          "An invited user must activate their account with their invitation.",
        );
      if (
        before.role === "SUPER_ADMIN" &&
        before.status === "ACTIVE" &&
        (role !== "SUPER_ADMIN" || status !== "ACTIVE")
      ) {
        const others = await db.user.count({
          where: { id: { not: id }, role: "SUPER_ADMIN", status: "ACTIVE" },
        });
        if (!others)
          throw new AdminError(
            "At least one active super administrator is required.",
          );
      }
      const after = await db.user.update({
        where: { id },
        data: { role, status, sessionVersion: { increment: 1 } },
        select,
      });
      await audit(db, actor, "UPDATE", "User", id, before, after);
      return id;
    },
    [...superAdmins],
  );
}

export async function revokeSessions() {
  return mutate(
    "/admin/settings",
    async (db, actor) => {
      await db.user.update({
        where: { id: actor },
        data: { sessionVersion: { increment: 1 } },
      });
      await db.session.deleteMany({ where: { userId: actor } });
      await audit(db, actor, "REVOKE_SESSIONS", "User", actor);
      return true;
    },
    [...roles],
  );
}

export async function changePassword(input: unknown) {
  return mutate(
    "/admin/settings",
    async (db, actor) => {
      const { current, password, code } = z
        .object({
          current: passwordInput,
          password: passwordSchema,
          code: codeInput,
        })
        .parse(input);
      const user = await db.user.findUniqueOrThrow({ where: { id: actor } });
      if (!user.passwordHash || !(await compare(current, user.passwordHash)))
        throw new AdminError("The current password is incorrect.");
      if (user.totpSecret && !verifyTotp(decryptSecret(user.totpSecret), code))
        throw new AdminError("Enter the current authenticator code.");
      const passwordHash = await hash(password, 12);
      await db.user.update({
        where: { id: actor, sessionVersion: user.sessionVersion },
        data: { passwordHash, sessionVersion: { increment: 1 } },
      });
      await audit(db, actor, "CHANGE_PASSWORD", "User", actor);
      return true;
    },
    [...roles],
  );
}

export async function beginTotp() {
  return mutate(
    "/admin/settings",
    async (_db, actor) => {
      const user = await prisma.user.findUniqueOrThrow({
        where: { id: actor },
        select: { email: true, totpSecret: true, passwordHash: true },
      });
      if (user.totpSecret || !user.passwordHash)
        throw new AdminError(
          "Authenticator enrollment is unavailable for this account.",
        );
      const secret = createTotpSecret();
      return {
        secret,
        ticket: encryptSecret(
          JSON.stringify({ actor, secret, expires: Date.now() + 10 * 60_000 }),
        ),
      };
    },
    [...roles],
  );
}

export async function changeTotp(input: unknown) {
  return mutate(
    "/admin/settings",
    async (db, actor) => {
      const { ticket, code, current } = z
        .object({
          ticket: z.string().max(500).optional(),
          code: codeInput,
          current: passwordInput,
        })
        .parse(input);
      const user = await db.user.findUniqueOrThrow({ where: { id: actor } });
      if (!user.passwordHash || !(await compare(current, user.passwordHash)))
        throw new AdminError("The current password is incorrect.");
      let next: string | null = null;
      if (ticket) {
        if (user.totpSecret)
          throw new AdminError("Disable the existing authenticator first.");
        let enrollment;
        try {
          enrollment = JSON.parse(decryptSecret(ticket));
        } catch {
          throw new AdminError("Authenticator enrollment expired.");
        }
        if (enrollment.actor !== actor || enrollment.expires < Date.now())
          throw new AdminError("Authenticator enrollment expired.");
        if (!verifyTotp(enrollment.secret, code))
          throw new AdminError("The authenticator code is incorrect.");
        next = encryptSecret(enrollment.secret);
      } else if (
        !user.totpSecret ||
        !verifyTotp(decryptSecret(user.totpSecret), code)
      ) {
        throw new AdminError("The authenticator code is incorrect.");
      }
      await db.user.update({
        where: { id: actor, sessionVersion: user.sessionVersion },
        data: { totpSecret: next, sessionVersion: { increment: 1 } },
      });
      await audit(
        db,
        actor,
        next ? "ENABLE_TOTP" : "DISABLE_TOTP",
        "User",
        actor,
      );
      return true;
    },
    [...roles],
  );
}

export async function clearGallery(input: unknown) {
  const parsed = z
    .object({
      confirmation: z.literal("DELETE ALL GALLERY DATA"),
      password: passwordInput,
      code: codeInput,
    })
    .safeParse(input);
  if (!parsed.success)
    return {
      success: false as const,
      error: "Enter the confirmation and current password.",
    };
  try {
    const actor = await requireRole([...superAdmins]);
    if (!(await consumeLimit("clear-gallery", actor.id, 5, 15)))
      throw new AdminError("Try again later.");
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: actor.id },
    });
    if (
      !user.passwordHash ||
      !(await compare(parsed.data.password, user.passwordHash))
    )
      throw new AdminError("The current password is incorrect.");
    if (
      user.totpSecret &&
      !verifyTotp(decryptSecret(user.totpSecret), parsed.data.code)
    )
      throw new AdminError("Enter the current authenticator code.");
    const images = await prisma.image.findMany({
      select: { id: true, url: true, cloudinaryPublicId: true },
    });
    for (const image of images) {
      if (new URL(image.url).hostname === "res.cloudinary.com")
        await destroyCloudAsset(image.cloudinaryPublicId);
      await prisma.$transaction(async (db) => {
        const result = await db.image.deleteMany({
          where: { id: image.id, cloudinaryPublicId: image.cloudinaryPublicId },
        });
        if (result.count)
          await audit(db, actor.id, "DELETE", "Image", image.id, image);
      });
    }
    return await mutate(
      "/",
      async (db, id) => {
        const remaining = await db.image.count();
        if (remaining)
          throw new AdminError(
            "New images were added during deletion. Retry to clear the remaining content.",
          );
        const deleted = {
          views: (await db.pageView.deleteMany()).count,
          messages: (await db.message.deleteMany()).count,
          team: (await db.teamMember.deleteMany()).count,
          testimonials: (await db.testimonial.deleteMany()).count,
          events: (await db.event.deleteMany()).count,
          categories: (await db.category.deleteMany()).count,
          tags: (await db.tag.deleteMany()).count,
          settings: (await db.setting.deleteMany()).count,
          images: images.length,
        };
        await audit(db, id, "DELETE_ALL", "Gallery", undefined, deleted);
        return deleted;
      },
      [...superAdmins],
    );
  } catch (error) {
    return {
      success: false as const,
      error:
        error instanceof AdminError
          ? error.message
          : "Deletion stopped before completion. Retry to clear the remaining content.",
    };
  } finally {
    revalidatePath("/", "layout");
  }
}

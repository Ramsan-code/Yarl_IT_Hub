"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AdminError, requireRole, writers } from "../../shared/permissions";
import { mutate, type Result } from "../../shared/result";
import { audit } from "../../shared/security";
import { connectTags } from "../../shared/tags";
import { identifier } from "../../events/schemas/event";
import { cloudId, imageEdit } from "../schemas/media";
import {
  destroyCloudAsset,
  getCloudAsset,
  verifyReceipt,
} from "../services/cloud";

function invalidatePublic() {
  revalidatePath("/", "layout");
}

export async function registerImage(input: unknown) {
  const schema = z.object({
    publicId: cloudId,
    eventId: z.string().max(100),
    receipt: z.string().max(100),
    filename: z.string().max(255),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success)
    return { success: false as const, error: "Invalid upload details." };
  const { publicId, eventId, receipt, filename } = parsed.data;
  let asset;
  try {
    const actor = await requireRole(writers);
    verifyReceipt(actor.id, publicId, eventId, receipt);
    const existing = await prisma.image.findUnique({
      where: { cloudinaryPublicId: publicId },
      select: { id: true },
    });
    if (existing)
      return {
        success: true as const,
        data: { id: existing.id, duplicate: false },
      };
    asset = await getCloudAsset(publicId);
  } catch (error) {
    return {
      success: false as const,
      error:
        error instanceof AdminError
          ? error.message
          : "Cloudinary could not verify this upload. Retry registration.",
    };
  }
  const result = await mutate("/admin/media", async (db, actor) => {
    const duplicate = asset.etag
      ? await db.image.findFirst({ where: { checksum: asset.etag } })
      : null;
    const image = await db.image.create({
      data: {
        cloudinaryPublicId: publicId,
        url: asset.secure_url,
        width: asset.width,
        height: asset.height,
        bytes: asset.bytes,
        format: asset.format,
        filename: filename || asset.original_filename || "",
        checksum: asset.etag,
        metadata: asset.metadata,
        blurDataURL: "",
        orientation:
          asset.width === asset.height
            ? "square"
            : asset.width > asset.height
              ? "landscape"
              : "portrait",
        eventId: eventId || null,
      },
    });
    await audit(db, actor, "CREATE", "Image", image.id, undefined, image);
    return { id: image.id, duplicate: Boolean(duplicate) };
  });
  if (result.success) invalidatePublic();
  return result;
}

export async function editImage(input: unknown) {
  const result = await mutate("/admin/media", async (db, actor) => {
    const { id, tags, eventId, cover, transform, ...fields } = imageEdit
      .extend({ id: identifier })
      .parse(input);
    const before = await db.image.findUniqueOrThrow({
      where: { id },
      include: { tags: true },
    });
    if (
      eventId &&
      !(await db.event.count({ where: { id: eventId, deletedAt: null } }))
    )
      throw new AdminError("This event is unavailable.");
    if (cover && eventId) {
      // Updating the parent serializes simultaneous cover changes for one event.
      await db.event.update({
        where: { id: eventId },
        data: { updatedAt: new Date() },
      });
      const covers = await db.image.findMany({
        where: { eventId, isCover: true, id: { not: id } },
      });
      for (const previous of covers) {
        const cleared = await db.image.update({
          where: { id: previous.id },
          data: { isCover: false },
        });
        await audit(
          db,
          actor,
          "UPDATE",
          "Image",
          cleared.id,
          previous,
          cleared,
        );
      }
    }
    const image = await db.image.update({
      where: { id },
      data: {
        ...fields,
        eventId: eventId || null,
        isCover: Boolean(cover && eventId),
        transforms: transform,
        tags: { set: await connectTags(db, tags) },
      },
      include: { tags: true },
    });
    await audit(db, actor, "UPDATE", "Image", id, before, image);
    return image.id;
  });
  if (result.success) invalidatePublic();
  return result;
}

export async function bulkImages(input: unknown): Promise<Result<number>> {
  const result = await mutate("/admin/media", async (db, actor) => {
    const values = z
      .object({
        ids: z.array(identifier).min(1).max(100),
        action: z.enum(["move", "tag", "order"]),
        value: z.string().max(500),
      })
      .parse(input);
    const tags =
      values.action === "tag" ? await connectTags(db, values.value) : [];
    if (
      values.action === "move" &&
      values.value &&
      !(await db.event.count({ where: { id: values.value, deletedAt: null } }))
    )
      throw new AdminError("This event is unavailable.");
    const rows = await db.image.findMany({
      where: { id: { in: values.ids } },
      include: { tags: true },
    });
    for (const before of rows) {
      const data =
        values.action === "move"
          ? { eventId: values.value || null, isCover: false }
          : values.action === "tag"
            ? { tags: { connect: tags } }
            : { order: values.ids.indexOf(before.id) };
      const after = await db.image.update({
        where: { id: before.id },
        data,
        include: { tags: true },
      });
      await audit(db, actor, "UPDATE", "Image", before.id, before, after);
    }
    return rows.length;
  });
  if (result.success) invalidatePublic();
  return result;
}

export async function deleteImages(input: unknown): Promise<Result<number>> {
  const parsed = z.array(identifier).min(1).max(100).safeParse(input);
  if (!parsed.success)
    return { success: false, error: "Select images to delete." };
  try {
    const actor = await requireRole(writers);
    const rows = await prisma.image.findMany({
      where: { id: { in: parsed.data } },
    });
    let count = 0;
    try {
      for (const image of rows) {
        if (new URL(image.url).hostname === "res.cloudinary.com")
          await destroyCloudAsset(image.cloudinaryPublicId);
        await prisma.$transaction(async (db) => {
          const deleted = await db.image.deleteMany({
            where: {
              id: image.id,
              cloudinaryPublicId: image.cloudinaryPublicId,
            },
          });
          if (deleted.count)
            await audit(db, actor.id, "DELETE", "Image", image.id, image);
        });
        count++;
      }
      return { success: true, data: count };
    } catch (error) {
      console.error("Media deletion failed", error);
      return {
        success: false,
        error: `Deleted ${count} of ${rows.length} images. Retry to finish.`,
      };
    } finally {
      revalidatePath("/admin/media");
      invalidatePublic();
    }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof AdminError
          ? error.message
          : "Could not delete images.",
    };
  }
}

export async function replaceImage(input: unknown) {
  const result = await mutate("/admin/media", async (db, actor) => {
    const { originalId, replacementId } = z
      .object({ originalId: identifier, replacementId: identifier })
      .refine((value) => value.originalId !== value.replacementId)
      .parse(input);
    const original = await db.image.findUniqueOrThrow({
      where: { id: originalId },
      include: { tags: true },
    });
    const uploaded = await db.image.findUniqueOrThrow({
      where: { id: replacementId },
      include: { tags: true },
    });
    const registration = await db.auditLog.findFirst({
      where: {
        actorId: actor,
        action: "CREATE",
        entity: "Image",
        entityId: replacementId,
        createdAt: { gte: new Date(Date.now() - 30 * 60_000) },
      },
    });
    if (
      !registration ||
      uploaded.isCover ||
      uploaded.eventId !== original.eventId
    )
      throw new AdminError(
        "Choose a fresh replacement image for the same event.",
      );
    const previousAsset = await db.image.update({
      where: { id: original.id },
      data: { cloudinaryPublicId: `pending-replacement-${uploaded.id}` },
    });
    const oldAsset = await db.image.update({
      where: { id: uploaded.id },
      data: {
        cloudinaryPublicId: original.cloudinaryPublicId,
        url: original.url,
        width: original.width,
        height: original.height,
        bytes: original.bytes,
        format: original.format,
        checksum: original.checksum,
        filename: original.filename,
        orientation: original.orientation,
        metadata:
          typeof original.metadata === "object" && original.metadata !== null
            ? original.metadata
            : undefined,
        blurDataURL: original.blurDataURL,
        eventId: null,
        isCover: false,
      },
    });
    const after = await db.image.update({
      where: { id: previousAsset.id },
      data: {
        cloudinaryPublicId: uploaded.cloudinaryPublicId,
        url: uploaded.url,
        width: uploaded.width,
        height: uploaded.height,
        bytes: uploaded.bytes,
        format: uploaded.format,
        checksum: uploaded.checksum,
        filename: uploaded.filename,
        orientation: uploaded.orientation,
        metadata:
          typeof uploaded.metadata === "object" && uploaded.metadata !== null
            ? uploaded.metadata
            : undefined,
        blurDataURL: uploaded.blurDataURL,
      },
    });
    await audit(db, actor, "REPLACE", "Image", original.id, original, after);
    await audit(db, actor, "UPDATE", "Image", uploaded.id, uploaded, oldAsset);
    return after.id;
  });
  if (result.success) invalidatePublic();
  return result;
}

"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { mutate } from "../../shared/result";
import { AdminError } from "../../shared/permissions";
import { audit } from "../../shared/security";
import { identifier } from "../schemas/event";
import { saveEventRecord } from "../services/events";

export async function saveEvent(input: unknown) {
  return mutate("/", (db, actor) => saveEventRecord(db, actor, input));
}

export async function changeEvents(input: unknown) {
  const result = await mutate("/admin/events", async (db, actor) => {
    const { ids, operation, categoryId, deletion } = z
      .object({
        ids: z.array(identifier).min(1).max(100),
        operation: z.enum([
          "publish",
          "unpublish",
          "archive",
          "delete",
          "restore",
          "category",
          "duplicate",
        ]),
        categoryId: identifier.nullable().optional(),
        deletion: z.iso.datetime().optional(),
      })
      .parse(input);
    const now = new Date();
    const rows = await db.event.findMany({
      where: {
        id: { in: ids },
        deletedAt:
          operation === "restore" && deletion ? new Date(deletion) : null,
      },
      include: { tags: true },
    });
    const changed: string[] = [];
    for (const before of rows) {
      if (operation === "restore" && !deletion) continue;
      if (operation === "publish" && (!before.description || !before.location))
        throw new AdminError(
          `Add a summary and location to “${before.title}” before publishing.`,
        );
      if (operation === "duplicate") {
        const { id, createdAt, updatedAt, tags, ...fields } = before;
        void id;
        void createdAt;
        void updatedAt;
        const copy = await db.event.create({
          data: {
            ...fields,
            title: `${before.title.slice(0, 150)} (copy)`,
            slug: `${before.slug.slice(0, 70)}-${randomBytes(4).toString("hex")}`,
            tags: { connect: tags.map((tag) => ({ id: tag.id })) },
            status: "DRAFT",
            scheduledAt: null,
            featured: false,
            views: 0,
          },
        });
        await audit(db, actor, "CREATE", "Event", copy.id, undefined, copy);
        changed.push(copy.id);
        continue;
      }
      const updates = {
        publish: { status: "PUBLISHED", scheduledAt: null },
        unpublish: { status: "DRAFT", scheduledAt: null },
        archive: { status: "ARCHIVED", scheduledAt: null },
        delete: { deletedAt: now },
        restore: { deletedAt: null },
        category: { categoryId: categoryId ?? null },
      } as const;
      const after = await db.event.update({
        where: { id: before.id, deletedAt: before.deletedAt },
        data: updates[operation],
      });
      await audit(
        db,
        actor,
        operation.toUpperCase(),
        "Event",
        before.id,
        before,
        after,
      );
      changed.push(before.id);
    }
    return { ids: changed, deletion: now.toISOString() };
  });
  if (result.success) revalidatePath("/", "layout");
  return result;
}

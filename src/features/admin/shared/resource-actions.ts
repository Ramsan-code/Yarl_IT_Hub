"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { identifier, slugify } from "../events/schemas/event";
import {
  categorySchema,
  resources,
  tagSchema,
  teamSchema,
  testimonialSchema,
} from "./resource-schema";
import { AdminError } from "./permissions";
import { mutate } from "./result";
import { audit } from "./security";

export async function saveResource(input: unknown) {
  const result = await mutate("/admin", async (db, actor) => {
    const { type, id, fields } = z
      .object({
        type: resources,
        id: identifier.optional(),
        fields: z.unknown(),
      })
      .parse(input);
    const before = id
      ? await {
          category: () => db.category.findUniqueOrThrow({ where: { id } }),
          tag: () => db.tag.findUniqueOrThrow({ where: { id } }),
          testimonial: () =>
            db.testimonial.findUniqueOrThrow({ where: { id } }),
          team: () => db.teamMember.findUniqueOrThrow({ where: { id } }),
        }[type]()
      : null;
    let record;
    if (type === "category") {
      const fieldsParsed = categorySchema.parse(fields);
      const slug = slugify(fieldsParsed.name);
      if (!slug)
        throw new AdminError(
          "Enter a category name containing letters or digits.",
        );
      const data = { ...fieldsParsed, slug };
      record = id
        ? await db.category.update({ where: { id }, data })
        : await db.category.create({ data });
    } else if (type === "tag") {
      const fieldsParsed = tagSchema.parse(fields);
      const slug = slugify(fieldsParsed.name);
      if (!slug)
        throw new AdminError("Enter a tag name containing letters or digits.");
      const data = { ...fieldsParsed, slug };
      record = id
        ? await db.tag.update({ where: { id }, data })
        : await db.tag.create({ data });
    } else if (type === "testimonial") {
      const data = testimonialSchema.parse(fields);
      record = id
        ? await db.testimonial.update({ where: { id }, data })
        : await db.testimonial.create({ data });
    } else {
      const data = teamSchema.parse(fields);
      record = id
        ? await db.teamMember.update({ where: { id }, data })
        : await db.teamMember.create({ data });
    }
    await audit(
      db,
      actor,
      id ? "UPDATE" : "CREATE",
      type,
      record.id,
      before,
      record,
    );
    return record.id;
  });
  if (result.success) revalidatePath("/", "layout");
  return result;
}

export async function deleteResource(input: unknown) {
  const result = await mutate("/admin", async (db, actor) => {
    const { type, id, reassign } = z
      .object({
        type: resources,
        id: identifier,
        reassign: identifier.optional(),
      })
      .parse(input);
    if (type === "category") {
      const events = await db.event.findMany({ where: { categoryId: id } });
      if (events.length && (!reassign || reassign === id))
        throw new AdminError(
          "Choose a replacement category for the associated events.",
        );
      if (events.length) {
        await db.category.findUniqueOrThrow({ where: { id: reassign } });
        for (const before of events) {
          const after = await db.event.update({
            where: { id: before.id },
            data: { categoryId: reassign },
          });
          await audit(db, actor, "UPDATE", "Event", before.id, before, after);
        }
      }
    }
    if (type === "tag") {
      const tag = await db.tag.findUniqueOrThrow({
        where: { id },
        select: { _count: { select: { events: true, images: true } } },
      });
      if (tag._count.events || tag._count.images)
        throw new AdminError(
          "Remove this tag from its events and images before deleting it.",
        );
    }
    const before = await {
      category: () => db.category.delete({ where: { id } }),
      tag: () => db.tag.delete({ where: { id } }),
      testimonial: () => db.testimonial.delete({ where: { id } }),
      team: () => db.teamMember.delete({ where: { id } }),
    }[type]();
    await audit(db, actor, "DELETE", type, id, before);
    return id;
  });
  if (result.success) revalidatePath("/", "layout");
  return result;
}

export async function orderCategories(input: unknown) {
  return mutate("/admin/categories", async (db, actor) => {
    const ids = z.array(identifier).min(1).max(200).parse(input);
    for (const [order, id] of ids.entries()) {
      const before = await db.category.findUniqueOrThrow({ where: { id } });
      if (before.order === order) continue;
      const after = await db.category.update({
        where: { id },
        data: { order },
      });
      await audit(db, actor, "UPDATE", "category", id, before, after);
    }
    return ids.length;
  });
}

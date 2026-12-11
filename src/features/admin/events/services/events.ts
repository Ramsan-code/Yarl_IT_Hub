import { randomBytes } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AdminError } from "../../shared/permissions";
import { audit } from "../../shared/security";
import { connectTags } from "../../shared/tags";
import { eventQuery, eventSchema, slugify } from "../schemas/event";

export async function listEvents(query: Record<string, unknown>) {
  const options = eventQuery.parse(query);
  const where: Prisma.EventWhereInput = {
    deletedAt: null,
    status: options.status,
    categoryId: options.category,
    location: options.location
      ? { contains: options.location, mode: "insensitive" }
      : undefined,
    date: {
      gte: options.from ? new Date(options.from) : undefined,
      lte: options.to ? new Date(`${options.to}T23:59:59.999Z`) : undefined,
    },
    OR: options.q
      ? [
          { title: { contains: options.q, mode: "insensitive" } },
          { slug: { contains: options.q, mode: "insensitive" } },
        ]
      : undefined,
  };
  const dir = options.dir;
  const sorting: Record<
    typeof options.sort,
    Prisma.EventOrderByWithRelationInput
  > = {
    title: { title: dir },
    category: { category: { name: dir } },
    date: { date: dir },
    location: { location: dir },
    hours: { hoursVolunteered: dir },
    images: { images: { _count: dir } },
    status: { status: dir },
    views: { views: dir },
    updated: { updatedAt: dir },
  };
  const size = 15;
  const [total, categories] = await Promise.all([
    prisma.event.count({ where }),
    prisma.category.findMany({
      select: { id: true, name: true },
      orderBy: [{ order: "asc" }, { name: "asc" }],
    }),
  ]);
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.min(options.page, pages);
  const rows = await prisma.event.findMany({
    where,
    skip: (page - 1) * size,
    take: size,
    orderBy: [sorting[options.sort], { id: "asc" }],
    include: {
      category: { select: { name: true } },
      images: {
        take: 1,
        orderBy: [{ isCover: "desc" }, { order: "asc" }],
        select: { url: true, altText: true },
      },
      _count: { select: { images: true } },
    },
  });
  return { rows, categories, page, pages, total, options };
}

export async function saveEventRecord(
  db: Prisma.TransactionClient,
  actor: string,
  input: unknown,
) {
  const {
    id,
    updatedAt,
    title,
    slug,
    tags,
    partners,
    date,
    endDate,
    categoryId,
    scheduledAt,
    ogImage,
    ...fields
  } = eventSchema.parse(input);
  const before = id
    ? await db.event.findFirst({
        where: { id, deletedAt: null },
        include: { tags: true },
      })
    : null;
  if (id && !before) throw new AdminError("This event is no longer available.");
  if (before && updatedAt !== before.updatedAt.toISOString())
    throw new AdminError(
      "This event changed since you opened it. Reload before saving.",
    );
  let nextSlug = slug || slugify(title) || "event";
  const existingSlug = await db.event.findUnique({
    where: { slug: nextSlug },
    select: { id: true },
  });
  if (existingSlug && existingSlug.id !== id)
    nextSlug = `${nextSlug.slice(0, 70)}-${randomBytes(4).toString("hex")}`;
  const tagLinks = await connectTags(db, tags);
  const data = {
    ...fields,
    title,
    slug: nextSlug,
    categoryId: categoryId || null,
    date: new Date(date),
    endDate: endDate ? new Date(endDate) : null,
    scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
    ogImage: ogImage || null,
    partners: partners
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean),
  };
  if (before) {
    const changed = await db.event.updateMany({
      where: { id: before.id, updatedAt: before.updatedAt, deletedAt: null },
      data,
    });
    if (!changed.count)
      throw new AdminError(
        "This event changed since you opened it. Reload before saving.",
      );
  }
  const event = before
    ? await db.event.update({
        where: { id: before.id },
        data: { tags: { set: tagLinks } },
        include: { tags: true },
      })
    : await db.event.create({
        data: { ...data, tags: { connect: tagLinks } },
        include: { tags: true },
      });
  await audit(
    db,
    actor,
    before ? "UPDATE" : "CREATE",
    "Event",
    event.id,
    before,
    event,
  );
  return {
    id: event.id,
    slug: event.slug,
    updatedAt: event.updatedAt.toISOString(),
  };
}

import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function library(query: Record<string, unknown>) {
  const filter = z
    .object({
      q: z.string().max(200).optional(),
      event: z.string().max(100).optional(),
      category: z.string().max(100).optional(),
      orientation: z.enum(["landscape", "portrait", "square"]).optional(),
      tag: z.string().max(100).optional(),
      from: z.iso.date().optional(),
      to: z.iso.date().optional(),
      page: z.coerce.number().int().positive().max(100_000).catch(1),
    })
    .parse(
      Object.fromEntries(
        Object.entries(query).map(([key, value]) => [
          key,
          typeof value === "string" && value ? value : undefined,
        ]),
      ),
    );
  const where: Prisma.ImageWhereInput = {
    eventId: filter.event === "unassigned" ? null : filter.event,
    event: filter.category ? { categoryId: filter.category } : undefined,
    orientation: filter.orientation,
    tags: filter.tag ? { some: { slug: filter.tag } } : undefined,
    createdAt: {
      gte: filter.from ? new Date(filter.from) : undefined,
      lte: filter.to ? new Date(`${filter.to}T23:59:59.999Z`) : undefined,
    },
    OR: filter.q
      ? [
          { caption: { contains: filter.q, mode: "insensitive" } },
          { filename: { contains: filter.q, mode: "insensitive" } },
        ]
      : undefined,
  };
  const [images, total, events, categories, tags, size] = await Promise.all([
    prisma.image.findMany({
      where,
      take: 36,
      skip: (filter.page - 1) * 36,
      orderBy: filter.event
        ? [{ order: "asc" }, { id: "asc" }]
        : [{ createdAt: "desc" }, { id: "asc" }],
      include: { tags: true, event: { select: { title: true } } },
    }),
    prisma.image.count({ where }),
    prisma.event.findMany({
      where: { deletedAt: null },
      select: { id: true, title: true },
      orderBy: { title: "asc" },
    }),
    prisma.category.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.tag.findMany({
      select: { slug: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.image.aggregate({ _sum: { bytes: true } }),
  ]);
  const checksums = images.flatMap((image) =>
    image.checksum ? [image.checksum] : [],
  );
  const duplicateRows = await prisma.image.groupBy({
    by: ["checksum"],
    where: { checksum: { in: checksums } },
    _count: { checksum: true },
  });
  return {
    images: images.map((image) => ({
      ...image,
      duplicate: duplicateRows.some(
        (row) => row.checksum === image.checksum && row._count.checksum > 1,
      ),
    })),
    total,
    events,
    categories,
    tags,
    filter,
    storage: size._sum.bytes ?? 0,
  };
}

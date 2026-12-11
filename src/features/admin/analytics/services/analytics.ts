import { prisma } from "@/lib/prisma";

export async function analytics(start: Date, end: Date) {
  const createdAt = { gte: start, lt: end };
  const where = { createdAt, imageId: null };
  const [views, unique, sources, devices, events, images, categories] =
    await Promise.all([
      prisma.pageView.count({ where }),
      prisma.pageView
        .groupBy({ by: ["visitor"], where })
        .then((rows) => rows.length),
      prisma.pageView.groupBy({
        by: ["source"],
        where,
        _count: { source: true },
        orderBy: { _count: { source: "desc" } },
        take: 20,
      }),
      prisma.pageView.groupBy({
        by: ["device"],
        where,
        _count: { device: true },
        orderBy: { _count: { device: "desc" } },
      }),
      prisma.pageView.groupBy({
        by: ["eventId"],
        where: { ...where, eventId: { not: null } },
        _count: { eventId: true },
        orderBy: { _count: { eventId: "desc" } },
        take: 12,
      }),
      prisma.pageView.groupBy({
        by: ["imageId"],
        where: { createdAt, imageId: { not: null } },
        _count: { imageId: true },
        orderBy: { _count: { imageId: "desc" } },
        take: 12,
      }),
      prisma.$queryRaw<{ name: string; value: bigint }[]>`
      SELECT c.name, count(*) AS value FROM "PageView" p
      JOIN "Event" e ON e.id = p."eventId" JOIN "Category" c ON c.id = e."categoryId"
      WHERE p."createdAt" >= ${start} AND p."createdAt" < ${end} AND p."imageId" IS NULL
      GROUP BY c.id, c.name ORDER BY value DESC LIMIT 12
    `,
    ]);
  const [eventNames, imageNames] = await Promise.all([
    prisma.event.findMany({
      where: {
        id: { in: events.flatMap((row) => (row.eventId ? [row.eventId] : [])) },
      },
      select: { id: true, title: true },
    }),
    prisma.image.findMany({
      where: {
        id: { in: images.flatMap((row) => (row.imageId ? [row.imageId] : [])) },
      },
      select: { id: true, caption: true, filename: true },
    }),
  ]);
  return {
    views,
    unique,
    groups: {
      "Traffic sources": sources.map((row) => ({
        name: row.source,
        value: row._count.source,
      })),
      Devices: devices.map((row) => ({
        name: row.device,
        value: row._count.device,
      })),
      "Top events": events.map((row) => ({
        name:
          eventNames.find((event) => event.id === row.eventId)?.title ??
          "Event",
        value: row._count.eventId,
      })),
      "Top images": images.map((row) => {
        const image = imageNames.find((image) => image.id === row.imageId);
        return {
          name: image?.caption || image?.filename || "Untitled image",
          value: row._count.imageId,
        };
      }),
      "Top categories": categories.map((row) => ({
        name: row.name,
        value: Number(row.value),
      })),
    },
  };
}

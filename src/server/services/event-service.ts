import { prisma } from "@/lib/prisma";

export function publicEventWhere() {
  return {
    status: "PUBLISHED" as const,
    deletedAt: null,
    OR: [{ scheduledAt: null }, { scheduledAt: { lte: new Date() } }],
  };
}

export async function getFeaturedEvents() {
  try {
    return await prisma.event.findMany({
      where: { ...publicEventWhere(), featured: true },
      include: {
        category: true,
        images: { orderBy: [{ isCover: "desc" }, { order: "asc" }], take: 1 },
      },
      orderBy: { date: "desc" },
    });
  } catch {
    return [];
  }
}

export async function getEventBySlug(slug: string) {
  try {
    return await prisma.event.findFirst({
      where: { ...publicEventWhere(), slug },
      include: {
        category: true,
        images: { orderBy: [{ isCover: "desc" }, { order: "asc" }] },
      },
    });
  } catch {
    return null;
  }
}

export async function getGalleryEvents() {
  try {
    return await prisma.event.findMany({
      where: publicEventWhere(),
      include: {
        category: true,
        images: { orderBy: [{ isCover: "desc" }, { order: "asc" }] },
      },
      orderBy: { date: "desc" },
    });
  } catch {
    return [];
  }
}

export async function getImpactStats() {
  try {
    const [eventCount, hours] = await Promise.all([
      prisma.event.count({ where: publicEventWhere() }),
      prisma.event.aggregate({
        where: publicEventWhere(),
        _sum: { hoursVolunteered: true, peopleHelped: true },
      }),
    ]);
    return {
      events: eventCount,
      hours: hours._sum.hoursVolunteered ?? 0,
      people: hours._sum.peopleHelped ?? 0,
    };
  } catch {
    return { events: 0, hours: 0, people: 0 };
  }
}

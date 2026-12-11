import { prisma } from "@/lib/prisma";

export async function getFeaturedEvents() {
  try {
    return await prisma.event.findMany({
      where: { featured: true },
      include: { category: true, images: { orderBy: { order: "asc" }, take: 1 } },
      orderBy: { date: "desc" },
    });
  } catch {
    return [];
  }
}

export async function getEventBySlug(slug: string) {
  try {
    return await prisma.event.findUnique({
      where: { slug },
      include: { category: true, images: { orderBy: { order: "asc" } } },
    });
  } catch {
    return null;
  }
}

export async function getGalleryEvents() {
  try {
    return await prisma.event.findMany({
      include: { category: true, images: { orderBy: { order: "asc" } } },
      orderBy: { date: "desc" },
    });
  } catch {
    return [];
  }
}

export async function getImpactStats() {
  try {
    const [eventCount, hours] = await Promise.all([
      prisma.event.count(),
      prisma.event.aggregate({ _sum: { hoursVolunteered: true, peopleHelped: true } }),
    ]);
    return {
      events: eventCount,
      hours: hours._sum.hoursVolunteered ?? 0,
      people: hours._sum.peopleHelped ?? 0,
    };
  } catch {
    return { events: 24, hours: 860, people: 1200 };
  }
}

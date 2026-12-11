import { prisma } from "@/lib/prisma";

export async function getFeaturedEvents() {
  return prisma.event.findMany({
    where: { featured: true },
    include: { category: true, images: { orderBy: { order: "asc" }, take: 1 } },
    orderBy: { date: "desc" },
  });
}

export async function getEventBySlug(slug: string) {
  return prisma.event.findUnique({
    where: { slug },
    include: { category: true, images: { orderBy: { order: "asc" } } },
  });
}

export async function getGalleryEvents() {
  return prisma.event.findMany({
    include: { category: true, images: { orderBy: { order: "asc" } } },
    orderBy: { date: "desc" },
  });
}

export async function getImpactStats() {
  const [eventCount, hours] = await Promise.all([
    prisma.event.count(),
    prisma.event.aggregate({ _sum: { hoursVolunteered: true, peopleHelped: true } }),
  ]);
  return {
    events: eventCount,
    hours: hours._sum.hoursVolunteered ?? 0,
    people: hours._sum.peopleHelped ?? 0,
  };
}

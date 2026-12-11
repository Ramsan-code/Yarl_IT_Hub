import { prisma } from "@/lib/prisma";

export async function overview(start: Date, end: Date, previous: Date) {
  const metrics = async (gte: Date, lt: Date) => {
    const createdAt = { gte, lt };
    const [events, images, unread] = await Promise.all([
      prisma.event.aggregate({
        where: { deletedAt: null, createdAt },
        _count: true,
        _sum: { hoursVolunteered: true, peopleHelped: true },
      }),
      prisma.image.aggregate({
        where: { createdAt },
        _count: true,
        _sum: { bytes: true },
      }),
      prisma.message.count({ where: { status: "UNREAD", createdAt } }),
    ]);
    return [
      events._count,
      images._count,
      events._sum.hoursVolunteered ?? 0,
      events._sum.peopleHelped ?? 0,
      images._sum.bytes ?? 0,
      unread,
    ];
  };
  const [
    current,
    prior,
    totals,
    events,
    uploads,
    activity,
    recent,
    upcoming,
    top,
  ] = await Promise.all([
    metrics(start, end),
    metrics(previous, start),
    metrics(new Date(0), new Date()),
    prisma.event.findMany({
      where: { deletedAt: null, date: { gte: start, lt: end } },
      select: {
        date: true,
        hoursVolunteered: true,
        category: { select: { name: true } },
      },
    }),
    prisma.image.findMany({
      where: { createdAt: { gte: start, lt: end } },
      select: { createdAt: true },
    }),
    prisma.auditLog.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: { actor: { select: { name: true, email: true } } },
    }),
    prisma.image.findMany({ take: 6, orderBy: { createdAt: "desc" } }),
    prisma.event.findMany({
      where: {
        deletedAt: null,
        status: { not: "ARCHIVED" },
        OR: [{ date: { gte: new Date() } }, { status: "DRAFT" }],
      },
      take: 6,
      orderBy: { date: "asc" },
    }),
    prisma.pageView.groupBy({
      by: ["eventId"],
      where: {
        eventId: { not: null },
        createdAt: { gte: start, lt: end },
        event: { deletedAt: null },
      },
      _count: { eventId: true },
      orderBy: { _count: { eventId: "desc" } },
      take: 5,
    }),
  ]);
  const eventNames = await prisma.event.findMany({
    where: {
      id: { in: top.flatMap((row) => (row.eventId ? [row.eventId] : [])) },
    },
    select: { id: true, title: true },
  });
  const eventMonths = new Map<string, number>();
  const imageMonths = new Map<string, number>();
  const hours = new Map<string, number>();
  const month = new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1),
  );
  while (month < end && eventMonths.size < 120) {
    const key = month.toISOString().slice(0, 7);
    eventMonths.set(key, 0);
    imageMonths.set(key, 0);
    month.setUTCMonth(month.getUTCMonth() + 1);
  }
  for (const event of events) {
    const key = event.date.toISOString().slice(0, 7);
    const category = event.category?.name ?? "Uncategorized";
    eventMonths.set(key, (eventMonths.get(key) ?? 0) + 1);
    hours.set(category, (hours.get(category) ?? 0) + event.hoursVolunteered);
  }
  for (const image of uploads) {
    const key = image.createdAt.toISOString().slice(0, 7);
    imageMonths.set(key, (imageMonths.get(key) ?? 0) + 1);
  }
  const series = (data: Map<string, number>) =>
    Array.from(data, ([name, value]) => ({ name, value }));
  return {
    current,
    prior,
    totals,
    activity,
    recent,
    upcoming,
    charts: [
      series(eventMonths),
      series(imageMonths),
      series(hours),
      top.map((row) => ({
        name:
          eventNames.find((event) => event.id === row.eventId)?.title ??
          "Event",
        value: row._count.eventId,
      })),
    ],
  };
}

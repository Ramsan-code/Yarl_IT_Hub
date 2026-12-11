import { prisma } from "@/lib/prisma";
import { getAdmin } from "@/features/admin/shared/permissions";
import { csvResponse } from "@/features/admin/shared/csv";
import { audit } from "@/features/admin/shared/security";

export async function GET(request: Request) {
  const user = await getAdmin();
  if (user?.role !== "SUPER_ADMIN")
    return new Response("Forbidden", { status: 403 });
  const [
    events,
    images,
    categories,
    tags,
    testimonials,
    team,
    messages,
    settings,
    views,
    users,
    activity,
  ] = await Promise.all([
    prisma.event.findMany({ include: { tags: { select: { id: true } } } }),
    prisma.image.findMany({ include: { tags: { select: { id: true } } } }),
    prisma.category.findMany(),
    prisma.tag.findMany(),
    prisma.testimonial.findMany(),
    prisma.teamMember.findMany(),
    prisma.message.findMany(),
    prisma.setting.findMany(),
    prisma.pageView.findMany(),
    prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, status: true },
    }),
    prisma.auditLog.findMany(),
  ]);
  const data = {
    events,
    images,
    categories,
    tags,
    testimonials,
    team,
    messages,
    settings,
    views,
    users,
    activity,
  };
  const csv = new URL(request.url).searchParams.get("format") === "csv";
  await audit(prisma, user.id, "EXPORT", "Gallery", undefined, undefined, {
    format: csv ? "csv" : "json",
  });
  if (csv)
    return csvResponse(
      "volunteer-works",
      ["Collection", "Record"],
      Object.entries(data).flatMap(([collection, rows]) =>
        rows.map((row) => [collection, JSON.stringify(row)]),
      ),
    );
  return Response.json(data, {
    headers: {
      "Content-Disposition": 'attachment; filename="volunteer-works.json"',
      "Cache-Control": "no-store",
    },
  });
}

import { prisma } from "@/lib/prisma";
import { requireAdminPage, writers } from "@/features/admin/shared/permissions";
import { ResourceManager } from "@/features/admin/shared/resource-manager";
import { PageHeader } from "@/features/admin/shared/ui";

export default async function TestimonialsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const user = await requireAdminPage();
  const [rows, events, params] = await Promise.all([
    prisma.testimonial.findMany({
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    }),
    prisma.event.findMany({
      where: { deletedAt: null },
      select: { id: true, title: true },
      orderBy: { title: "asc" },
    }),
    searchParams,
  ]);
  return (
    <>
      <PageHeader
        title="Testimonials"
        description="Manage quotes from volunteers and community partners."
      />
      <ResourceManager
        kind="testimonial"
        editable={writers.includes(user.role)}
        create={params.new === "1"}
        events={events}
        rows={rows.map(({ id, createdAt, updatedAt, ...fields }) => {
          void createdAt;
          void updatedAt;
          return {
            id,
            title: fields.author,
            subtitle: `${fields.rating}/5 · ${fields.published ? "Published" : "Draft"} · ${fields.quote}`,
            fields,
          };
        })}
      />
    </>
  );
}

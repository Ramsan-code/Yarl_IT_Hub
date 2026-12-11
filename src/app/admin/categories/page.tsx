import { prisma } from "@/lib/prisma";
import { requireAdminPage, writers } from "@/features/admin/shared/permissions";
import { ResourceManager } from "@/features/admin/shared/resource-manager";
import { PageHeader } from "@/features/admin/shared/ui";

export default async function CategoriesPage() {
  const user = await requireAdminPage();
  const [categories, tags] = await Promise.all([
    prisma.category.findMany({
      orderBy: [{ order: "asc" }, { name: "asc" }],
      include: { _count: { select: { events: true } } },
    }),
    prisma.tag.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { events: true, images: true } } },
    }),
  ]);
  const editable = writers.includes(user.role);
  return (
    <>
      <PageHeader
        title="Categories and tags"
        description="Organize events and gallery images."
      />
      <div className="grid gap-5">
        <ResourceManager
          kind="category"
          editable={editable}
          rows={categories.map(({ id, name, color, icon, order, _count }) => ({
            id,
            title: name,
            subtitle: `${_count.events} events · ${icon}`,
            usage: _count.events,
            fields: { name, color, icon, order },
          }))}
        />
        <ResourceManager
          kind="tag"
          editable={editable}
          rows={tags.map(({ id, name, _count }) => ({
            id,
            title: name,
            subtitle: `${_count.events} events · ${_count.images} images`,
            fields: { name },
          }))}
        />
      </div>
    </>
  );
}

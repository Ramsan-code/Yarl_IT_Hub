import { prisma } from "@/lib/prisma";
import { requireAdminPage, writers } from "@/features/admin/shared/permissions";
import { ResourceManager } from "@/features/admin/shared/resource-manager";
import { PageHeader } from "@/features/admin/shared/ui";

export default async function TeamPage() {
  const user = await requireAdminPage();
  const rows = await prisma.teamMember.findMany({ orderBy: { name: "asc" } });
  return (
    <>
      <PageHeader
        title="Volunteers and team"
        description="Manage public profiles and volunteer contributions."
      />
      <ResourceManager
        kind="team"
        editable={writers.includes(user.role)}
        rows={rows.map(
          ({ id, createdAt, updatedAt, joinedAt, socials, ...fields }) => {
            void createdAt;
            void updatedAt;
            return {
              id,
              title: fields.name,
              subtitle: `${fields.role} · ${fields.hours} hours · ${fields.visible ? "Visible" : "Hidden"}`,
              fields: {
                ...fields,
                joinedAt: joinedAt.toISOString().slice(0, 10),
                socials: socials.join("\n"),
              },
            };
          },
        )}
      />
    </>
  );
}

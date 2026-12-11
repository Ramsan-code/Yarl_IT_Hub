import Link from "next/link";
import { requireAdminPage, writers } from "@/features/admin/shared/permissions";
import { PageHeader } from "@/features/admin/shared/ui";
import { listEvents } from "@/features/admin/events/services/events";
import { EventsTable } from "@/features/admin/events/components/table";

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireAdminPage();
  const data = await listEvents(await searchParams);
  const canEdit = writers.includes(user.role);
  const { options } = data;
  return (
    <>
      <PageHeader
        title="Events"
        description="Manage stories, schedules, and public event listings."
      >
        {canEdit && (
          <Link href="/admin/events/new" className="admin-primary">
            New event
          </Link>
        )}
      </PageHeader>
      <form className="admin-card mb-5 flex flex-wrap items-end gap-3 p-4">
        <label className="grid gap-1 text-xs">
          Search
          <input
            name="q"
            placeholder="Title or slug"
            defaultValue={options.q}
          />
        </label>
        <label className="grid gap-1 text-xs">
          Status
          <select name="status" defaultValue={options.status ?? ""}>
            <option value="">All statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="PUBLISHED">Published</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs">
          Category
          <select name="category" defaultValue={options.category ?? ""}>
            <option value="">All categories</option>
            {data.categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-xs">
          Location
          <input name="location" defaultValue={options.location} />
        </label>
        <label className="grid gap-1 text-xs">
          From
          <input type="date" name="from" defaultValue={options.from} />
        </label>
        <label className="grid gap-1 text-xs">
          Through
          <input type="date" name="to" defaultValue={options.to} />
        </label>
        <label className="grid gap-1 text-xs lg:hidden">
          Sort
          <select name="sort" defaultValue={options.sort}>
            <option value="date">Date</option>
            <option value="title">Title</option>
            <option value="views">Views</option>
            <option value="updated">Updated</option>
          </select>
        </label>
        <button className="admin-button">Filter</button>
        <Link href="/admin/events" className="admin-button">
          Reset
        </Link>
      </form>
      <EventsTable
        key={data.rows.map((row) => row.id).join(",")}
        data={data}
        canEdit={canEdit}
      />
    </>
  );
}

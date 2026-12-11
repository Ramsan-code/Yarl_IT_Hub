import { cloudStorage } from "@/features/admin/media/services/storage";
import { StorageMeter } from "@/features/admin/media/components/storage-meter";
import Link from "next/link";
import { requireAdminPage, writers } from "@/features/admin/shared/permissions";
import { PageHeader } from "@/features/admin/shared/ui";
import { library } from "@/features/admin/media/services/library";
import { MediaLibrary } from "@/features/admin/media/components/library";

export default async function MediaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [user, params] = await Promise.all([requireAdminPage(), searchParams]);
  const [data, usage] = await Promise.all([library(params), cloudStorage()]);
  const { filter } = data;
  const pagination = (page: number) => {
    const query = new URLSearchParams(
      Object.entries(params).flatMap(([key, value]) =>
        typeof value === "string" ? [[key, value]] : [],
      ),
    );
    query.set("page", String(page));
    return `/admin/media?${query}`;
  };
  return (
    <>
      <PageHeader
        title="Media library"
        description="Upload, organize, and edit gallery images."
      />
      {usage.status === "connected" && (
        <div className="admin-card mb-4 p-4">
          <StorageMeter usage={usage} />
        </div>
      )}
      <form className="admin-card mb-5 flex flex-wrap items-end gap-3 p-4">
        <label className="grid gap-1 text-xs">
          Search
          <input
            name="q"
            defaultValue={filter.q}
            placeholder="Caption or filename"
          />
        </label>
        <label className="grid gap-1 text-xs">
          Event
          <select name="event" defaultValue={filter.event ?? ""}>
            <option value="">All events</option>
            <option value="unassigned">Unused images</option>
            {data.events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.title}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-xs">
          Category
          <select name="category" defaultValue={filter.category ?? ""}>
            <option value="">All categories</option>
            {data.categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-xs">
          Orientation
          <select name="orientation" defaultValue={filter.orientation ?? ""}>
            <option value="">Any orientation</option>
            <option>landscape</option>
            <option>portrait</option>
            <option>square</option>
          </select>
        </label>
        <label className="grid gap-1 text-xs">
          Tag
          <select name="tag" defaultValue={filter.tag ?? ""}>
            <option value="">All tags</option>
            {data.tags.map((tag) => (
              <option key={tag.slug} value={tag.slug}>
                {tag.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-xs">
          From
          <input type="date" name="from" defaultValue={filter.from} />
        </label>
        <label className="grid gap-1 text-xs">
          Through
          <input type="date" name="to" defaultValue={filter.to} />
        </label>
        <button className="admin-button">Filter</button>
      </form>
      <MediaLibrary
        key={JSON.stringify(filter)}
        data={data}
        editable={writers.includes(user.role)}
        openUpload={params.upload === "1"}
        imageId={typeof params.image === "string" ? params.image : undefined}
      />
      <nav aria-label="Media pagination" className="mt-4 flex gap-2">
        {filter.page > 1 && (
          <Link className="admin-button" href={pagination(filter.page - 1)}>
            Previous
          </Link>
        )}
        {data.total > filter.page * 36 && (
          <Link className="admin-button" href={pagination(filter.page + 1)}>
            Next
          </Link>
        )}
      </nav>
    </>
  );
}

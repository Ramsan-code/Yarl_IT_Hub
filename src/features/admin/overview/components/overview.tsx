/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { ReactNode } from "react";
import { requireAdminPage, writers } from "../../shared/permissions";
import { PageHeader, EmptyState } from "../../shared/ui";
import { getDateRange } from "../../shared/date-range";
import { DateFilter } from "../../shared/date-filter";
import { overview } from "../services/overview";
import { DashboardChart, StatCard } from "./visuals";

const labels = [
  "Total events",
  "Total images",
  "Volunteer hours",
  "People helped",
  "Cloudinary media stored",
  "Unread messages",
];
const charts = [
  ["Events per month", "bar"],
  ["Images uploaded", "area"],
  ["Hours by category", "pie"],
  ["Top events by views", "horizontal"],
] as const;

export async function Overview({
  params,
  actions,
}: {
  params: { range?: string; from?: string; to?: string };
  actions: ReactNode;
}) {
  const user = await requireAdminPage();
  const range = getDateRange(params);
  const data = await overview(range.start, range.end, range.previous);
  return (
    <>
      <PageHeader
        title="Overview"
        description="Volunteer activity, gallery engagement, and recent changes."
      >
        <DateFilter {...params} range={range.range} />
      </PageHeader>
      {writers.includes(user.role) && (
        <div className="mb-5 flex flex-wrap gap-2">{actions}</div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {labels.map((label, i) => (
          <StatCard
            key={label}
            label={label}
            value={data.totals[i]}
            current={data.current[i]}
            prior={data.prior[i]}
            storage={i === 4}
          />
        ))}
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {charts.map(([title, kind], i) => (
          <DashboardChart
            key={title}
            title={title}
            kind={kind}
            data={data.charts[i]}
          />
        ))}
      </div>
      <div className="mt-5 grid gap-4 xl:grid-cols-3">
        <section className="admin-card p-5">
          <h2 className="mb-4 font-semibold">Recent uploads</h2>
          {data.recent.length ? (
            <div className="grid grid-cols-3 gap-2">
              {data.recent.map((image) => (
                <Link key={image.id} href={`/admin/media?image=${image.id}`}>
                  <img
                    src={image.url}
                    alt={image.altText || image.caption || "View image details"}
                    className="aspect-square w-full rounded-lg object-cover"
                    loading="lazy"
                  />
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState>No images uploaded yet.</EmptyState>
          )}
        </section>
        <section className="admin-card p-5">
          <h2 className="mb-4 font-semibold">Upcoming and draft events</h2>
          {data.upcoming.length ? (
            <ul className="space-y-3 text-sm">
              {data.upcoming.map((event) => (
                <li key={event.id}>
                  <Link
                    className="underline"
                    href={`/admin/events/${event.id}/edit`}
                  >
                    {event.title}
                  </Link>
                  <p className="text-[var(--admin-muted)]">
                    {event.date.toISOString().slice(0, 10)} ·{" "}
                    {event.status.toLowerCase()}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState>No upcoming or draft events.</EmptyState>
          )}
        </section>
        <section className="admin-card p-5">
          <h2 className="mb-4 font-semibold">Recent activity</h2>
          {data.activity.length ? (
            <ul className="space-y-3 text-sm">
              {data.activity.map((row) => (
                <li key={row.id}>
                  <p>
                    {row.actor?.name ?? row.actor?.email ?? "System"} ·{" "}
                    {row.action.toLowerCase()} {row.entity}
                  </p>
                  <time className="text-[var(--admin-muted)]">
                    {row.createdAt.toISOString().slice(0, 10)}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState>No activity recorded yet.</EmptyState>
          )}
        </section>
      </div>
    </>
  );
}

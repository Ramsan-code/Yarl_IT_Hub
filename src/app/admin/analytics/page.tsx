import { analytics } from "@/features/admin/analytics/services/analytics";
import { requireAdminPage } from "@/features/admin/shared/permissions";
import { getDateRange } from "@/features/admin/shared/date-range";
import { DateFilter } from "@/features/admin/shared/date-filter";
import { PageHeader } from "@/features/admin/shared/ui";
import { DashboardChart } from "@/features/admin/overview/components/visuals";

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; from?: string; to?: string }>;
}) {
  await requireAdminPage();
  const params = await searchParams;
  const { range, start, end } = getDateRange(params);
  const data = await analytics(start, end);
  const query = new URLSearchParams({
    range,
    from: params.from ?? "",
    to: params.to ?? "",
  });
  return (
    <>
      <PageHeader
        title="Analytics"
        description="First-party traffic and gallery engagement."
      >
        <DateFilter {...params} range={range} />
        <a className="admin-button" href={`/admin/analytics/export?${query}`}>
          Export CSV
        </a>
      </PageHeader>
      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        {[
          ["Page views", data.views],
          ["Unique visitors", data.unique],
        ].map(([label, value]) => (
          <section className="admin-card p-5" key={label}>
            <h2 className="text-sm text-[var(--admin-muted)]">{label}</h2>
            <p className="mt-2 text-3xl font-semibold">
              {Number(value).toLocaleString()}
            </p>
          </section>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {Object.entries(data.groups).map(([title, rows]) => (
          <DashboardChart
            title={title}
            key={title}
            data={rows.map((row, index) => ({
              ...row,
              name:
                rows.findIndex((item) => item.name === row.name) === index
                  ? row.name
                  : `${row.name} (${index + 1})`,
            }))}
            kind={title === "Devices" ? "pie" : "horizontal"}
          />
        ))}
      </div>
    </>
  );
}

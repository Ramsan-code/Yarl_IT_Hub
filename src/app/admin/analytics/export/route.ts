import { analytics } from "@/features/admin/analytics/services/analytics";
import { getAdmin } from "@/features/admin/shared/permissions";
import { csvResponse } from "@/features/admin/shared/csv";
import { getDateRange } from "@/features/admin/shared/date-range";

export async function GET(request: Request) {
  if (!(await getAdmin())) return new Response("Unauthorized", { status: 401 });
  const { start, end } = getDateRange(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  const data = await analytics(start, end);
  return csvResponse(
    "analytics",
    ["Group", "Metric", "Count"],
    [
      ["Summary", "Page views", data.views],
      ["Summary", "Unique visitors", data.unique],
      ...Object.entries(data.groups).flatMap(([group, items]) =>
        items.map((item) => [group, item.name, item.value]),
      ),
    ],
  );
}

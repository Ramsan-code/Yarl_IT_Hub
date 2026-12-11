import { prisma } from "@/lib/prisma";
import { getAdmin } from "@/features/admin/shared/permissions";
import { csvResponse } from "@/features/admin/shared/csv";
import { messageFilter } from "@/features/admin/messages/services/inbox";

export async function GET(request: Request) {
  if (!(await getAdmin())) return new Response("Unauthorized", { status: 401 });
  const params = new URL(request.url).searchParams;
  const { where } = messageFilter(params.get("status"), params.get("q"));
  const rows = await prisma.message.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });
  return csvResponse(
    "messages",
    ["Received", "Status", "Name", "Email", "Message"],
    rows.map((row) => [
      row.createdAt,
      row.status,
      row.name,
      row.email,
      row.body,
    ]),
  );
}

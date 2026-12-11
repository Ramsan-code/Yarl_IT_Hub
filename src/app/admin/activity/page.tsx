import Link from "next/link";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/features/admin/shared/permissions";
import { EmptyState, PageHeader } from "@/features/admin/shared/ui";

const filters = z.object({
  user: z.string().min(1).max(100).optional().catch(undefined),
  action: z
    .string()
    .regex(/^[A-Z_]+$/)
    .max(30)
    .optional()
    .catch(undefined),
  from: z.iso.date().optional().catch(undefined),
  to: z.iso.date().optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(100_000).catch(1),
});

function difference(before: unknown, after: unknown) {
  const left =
    before && typeof before === "object" && !Array.isArray(before)
      ? (before as Record<string, unknown>)
      : {};
  const right =
    after && typeof after === "object" && !Array.isArray(after)
      ? (after as Record<string, unknown>)
      : {};
  const keys = Array.from(
    new Set([...Object.keys(left), ...Object.keys(right)]),
  );
  return keys
    .filter((key) => JSON.stringify(left[key]) !== JSON.stringify(right[key]))
    .map((key) => [key, left[key], right[key]] as const);
}

export default async function ActivityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminPage();
  const params = filters.parse(await searchParams);
  const where = {
    actorId: params.user,
    action: params.action,
    createdAt: {
      gte: params.from ? new Date(params.from) : undefined,
      lte: params.to ? new Date(`${params.to}T23:59:59.999Z`) : undefined,
    },
  };
  const [rows, total, actors, actions] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      include: { actor: { select: { name: true, email: true } } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (params.page - 1) * 25,
      take: 25,
    }),
    prisma.auditLog.count({ where }),
    prisma.user.findMany({
      select: { id: true, name: true, email: true },
      orderBy: { email: "asc" },
    }),
    prisma.auditLog.findMany({
      distinct: ["action"],
      select: { action: true },
      orderBy: { action: "asc" },
    }),
  ]);
  const link = (page: number) => {
    const query = new URLSearchParams({ page: String(page) });
    for (const key of ["user", "action", "from", "to"] as const)
      if (params[key]) query.set(key, params[key]);
    return `/admin/activity?${query}`;
  };
  return (
    <>
      <PageHeader
        title="Activity log"
        description="Review changes and sign-ins across the dashboard."
      />
      <form className="admin-card mb-4 flex flex-wrap items-end gap-3 p-4">
        <label className="grid gap-1 text-xs">
          User
          <select name="user" defaultValue={params.user ?? ""}>
            <option value="">All users</option>
            {actors.map((actor) => (
              <option value={actor.id} key={actor.id}>
                {actor.name ?? actor.email}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-xs">
          Action
          <select name="action" defaultValue={params.action ?? ""}>
            <option value="">All actions</option>
            {actions.map(({ action }) => (
              <option key={action}>{action}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-xs">
          From
          <input name="from" type="date" defaultValue={params.from} />
        </label>
        <label className="grid gap-1 text-xs">
          Through
          <input name="to" type="date" defaultValue={params.to} />
        </label>
        <button className="admin-button">Filter</button>
      </form>
      {rows.length ? (
        <ol className="grid gap-3">
          {rows.map((row) => {
            const changes = difference(row.before, row.after);
            return (
              <li key={row.id} className="admin-card p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-semibold">
                    {row.action.replaceAll("_", " ").toLowerCase()} ·{" "}
                    {row.entity}
                  </h2>
                  <time
                    dateTime={row.createdAt.toISOString()}
                    className="text-xs text-[var(--admin-muted)]"
                  >
                    {row.createdAt.toISOString().slice(0, 16).replace("T", " ")}{" "}
                    UTC
                  </time>
                </div>
                <p className="mt-1 break-all text-sm text-[var(--admin-muted)]">
                  {row.actor?.name ?? row.actor?.email ?? "System"}
                  {row.entityId && ` · ${row.entityId}`}
                </p>
                {changes.length > 0 && (
                  <details className="mt-2 text-sm">
                    <summary className="cursor-pointer">Show changes</summary>
                    <dl className="mt-2 grid gap-2">
                      {changes.map(([key, before, after]) => (
                        <div
                          key={key}
                          className="rounded bg-[var(--admin-bg)] p-2"
                        >
                          <dt className="font-medium">{key}</dt>
                          <dd className="grid gap-2 break-all text-xs sm:grid-cols-2">
                            <span>
                              Before · {JSON.stringify(before) ?? "—"}
                            </span>
                            <span>After · {JSON.stringify(after) ?? "—"}</span>
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </details>
                )}
              </li>
            );
          })}
        </ol>
      ) : (
        <EmptyState>No activity matches these filters.</EmptyState>
      )}
      <nav className="mt-4 flex gap-2" aria-label="Activity pagination">
        {params.page > 1 && (
          <Link className="admin-button" href={link(params.page - 1)}>
            Previous
          </Link>
        )}
        {total > params.page * 25 && (
          <Link className="admin-button" href={link(params.page + 1)}>
            Next
          </Link>
        )}
      </nav>
    </>
  );
}

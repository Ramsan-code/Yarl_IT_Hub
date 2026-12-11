import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdminPage, writers } from "@/features/admin/shared/permissions";
import { PageHeader } from "@/features/admin/shared/ui";
import { messageStatus } from "@/features/admin/messages/schemas/message";
import { messageFilter } from "@/features/admin/messages/services/inbox";
import { Inbox } from "@/features/admin/messages/components/inbox";

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
}) {
  const [user, params] = await Promise.all([requireAdminPage(), searchParams]);
  const { where, q } = messageFilter(params.status, params.q);
  const page = Math.min(
    10_000,
    Math.max(1, Number.parseInt(params.page ?? "", 10) || 1),
  );
  const [messages, total] = await Promise.all([
    prisma.message.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 25,
      skip: (page - 1) * 25,
    }),
    prisma.message.count({ where }),
  ]);
  const query = new URLSearchParams({ status: where.status, q });
  return (
    <>
      <PageHeader
        title="Messages"
        description="Contact submissions from the public website."
      >
        <a className="admin-button" href={`/admin/messages/export?${query}`}>
          Export CSV
        </a>
      </PageHeader>
      <nav className="mb-4 flex flex-wrap gap-2" aria-label="Inbox status">
        {messageStatus.options.map((status) => (
          <Link
            key={status}
            aria-current={status === where.status ? "page" : undefined}
            className={
              status === where.status
                ? "admin-primary capitalize"
                : "admin-button capitalize"
            }
            href={`/admin/messages?${new URLSearchParams({ status, q })}`}
          >
            {status.toLowerCase()}
          </Link>
        ))}
      </nav>
      <form className="mb-4 flex flex-wrap gap-2">
        <input type="hidden" name="status" value={where.status} />
        <input
          name="q"
          aria-label="Search messages"
          defaultValue={q}
          placeholder="Search messages"
        />
        <button className="admin-button">Search</button>
      </form>
      <Inbox
        key={`${query}:${page}`}
        messages={messages}
        editable={writers.includes(user.role)}
      />
      <nav aria-label="Inbox pagination" className="mt-4 flex gap-2">
        {page > 1 && (
          <Link className="admin-button" href={`?${query}&page=${page - 1}`}>
            Previous
          </Link>
        )}
        {total > page * 25 && (
          <Link className="admin-button" href={`?${query}&page=${page + 1}`}>
            Next
          </Link>
        )}
      </nav>
    </>
  );
}

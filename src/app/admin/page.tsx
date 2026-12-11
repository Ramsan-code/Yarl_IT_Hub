import Link from "next/link";
import { Overview } from "@/features/admin/overview/components/overview";

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; from?: string; to?: string }>;
}) {
  return (
    <Overview
      params={await searchParams}
      actions={
        <>
          <Link className="admin-primary" href="/admin/events/new">
            New event
          </Link>
          <Link className="admin-button" href="/admin/media?upload=1">
            Upload images
          </Link>
          <Link className="admin-button" href="/admin/testimonials?new=1">
            Add testimonial
          </Link>
        </>
      }
    />
  );
}

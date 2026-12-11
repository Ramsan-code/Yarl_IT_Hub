import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdminPage, writers } from "../../shared/permissions";
import { PageHeader } from "../../shared/ui";
import { EventForm, type EventFields } from "./event-form";

export async function EventEditorPage({ id }: { id?: string }) {
  const user = await requireAdminPage();
  const editable = writers.includes(user.role);
  if (!id && !editable) redirect("/admin/events");
  const [event, categories] = await Promise.all([
    id
      ? prisma.event.findFirst({
          where: { id, deletedAt: null },
          include: {
            tags: true,
            images: {
              take: 1,
              orderBy: [{ isCover: "desc" }, { order: "asc" }],
            },
          },
        })
      : null,
    prisma.category.findMany({
      select: { id: true, name: true },
      orderBy: [{ order: "asc" }, { name: "asc" }],
    }),
  ]);
  if (id && !event) notFound();
  const asDate = (date?: Date | null) => date?.toISOString().slice(0, 10) ?? "";
  const initial: EventFields = {
    title: event?.title ?? "",
    slug: event?.slug ?? "",
    description: event?.description ?? "",
    story: event?.story ?? "",
    date: asDate(event?.date ?? new Date()),
    endDate: asDate(event?.endDate),
    location: event?.location ?? "",
    latitude: event?.latitude?.toString() ?? "",
    longitude: event?.longitude?.toString() ?? "",
    categoryId: event?.categoryId ?? "",
    tags: event?.tags.map((tag) => tag.name).join(", ") ?? "",
    partners: event?.partners.join(", ") ?? "",
    hoursVolunteered: event?.hoursVolunteered ?? 0,
    peopleHelped: event?.peopleHelped ?? 0,
    status: event?.status ?? "DRAFT",
    scheduledAt: event?.scheduledAt?.toISOString() ?? "",
    featured: event?.featured ?? false,
    metaTitle: event?.metaTitle ?? "",
    metaDescription: event?.metaDescription ?? "",
    ogImage: event?.ogImage ?? "",
  };
  return (
    <>
      <PageHeader title={event?.title ?? "New event"}>
        <Link href="/admin/events" className="admin-button">
          Back to events
        </Link>
      </PageHeader>
      <EventForm
        id={id}
        actor={user.id}
        version={event?.updatedAt.toISOString()}
        initial={initial}
        categories={categories}
        editable={editable}
        cover={event?.images[0]}
      />
    </>
  );
}

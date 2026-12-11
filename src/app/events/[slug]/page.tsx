import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { CalendarDays, Clock3, MapPin, Users } from "lucide-react";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { getEventBySlug } from "@/server/services/event-service";

import { GalleryGrid } from "@/components/gallery-grid";
import { deliveryUrl } from "@/features/admin/media/schemas/delivery";
import { Story } from "@/features/admin/events/components/story";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  return event
    ? {
        title: event.metaTitle || event.title,
        description: event.metaDescription || event.description,
        openGraph: event.ogImage ? { images: [event.ogImage] } : undefined,
      }
    : { title: "Event not found" };
}

export default async function EventPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();
  const current = event;

  return (
    <main>
      <PublicHeader />
      <section className="relative min-h-[620px] bg-[#17332d] text-white">
        {current.images[0] && (
          <Image
            unoptimized
            src={deliveryUrl(current.images[0])}
            alt={current.images[0]?.altText ?? current.title}
            fill
            priority
            sizes="100vw"
            className="object-cover opacity-60"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#17332d] via-[#17332d]/20 to-[#17332d]/30" />
        <div className="relative mx-auto flex min-h-[620px] max-w-7xl items-end px-5 pb-14 md:px-8">
          <div>
            <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs backdrop-blur">
              {current.category?.name ?? "Community"}
            </span>
            <h1 className="mt-5 max-w-4xl text-5xl font-semibold tracking-tight md:text-7xl">
              {current.title}
            </h1>
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-16 md:grid-cols-[1fr_280px] md:px-8 md:py-24">
        <article>
          <p className="text-xl leading-8 text-[#42564f]">
            {current.description}
          </p>
          <div className="mt-8 space-y-5 leading-8 text-[#66766f]">
            <Story value={current.story} />
          </div>
        </article>
        <aside className="h-fit rounded-[24px] border border-[var(--line)] bg-white p-6 shadow-sm">
          <h2 className="font-semibold">Event details</h2>
          <dl className="mt-5 space-y-4 text-sm">
            <div className="flex gap-3">
              <CalendarDays className="mt-0.5 size-5 text-[#e66c45]" />
              <div>
                <dt className="text-[#66766f]">Date</dt>
                <dd className="mt-1 font-medium">
                  {new Date(current.date).toLocaleDateString("en", {
                    dateStyle: "long",
                  })}
                </dd>
              </div>
            </div>
            <div className="flex gap-3">
              <MapPin className="mt-0.5 size-5 text-[#e66c45]" />
              <div>
                <dt className="text-[#66766f]">Location</dt>
                <dd className="mt-1 font-medium">{current.location}</dd>
              </div>
            </div>
            <div className="flex gap-3">
              <Clock3 className="mt-0.5 size-5 text-[#e66c45]" />
              <div>
                <dt className="text-[#66766f]">Hours volunteered</dt>
                <dd className="mt-1 font-medium">{current.hoursVolunteered}</dd>
              </div>
            </div>
            <div className="flex gap-3">
              <Users className="mt-0.5 size-5 text-[#e66c45]" />
              <div>
                <dt className="text-[#66766f]">People helped</dt>
                <dd className="mt-1 font-medium">{current.peopleHelped}</dd>
              </div>
            </div>
          </dl>
        </aside>
      </section>
      {current.images.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 pb-16 md:px-8">
          <h2 className="mb-5 text-2xl font-semibold">Event photos</h2>
          <GalleryGrid
            items={current.images.map((image) => ({
              id: image.id,
              title: current.title,
              category: current.category?.name ?? "Community",
              url: deliveryUrl(image),
              caption: image.caption,
              altText: image.altText,
              width: image.width,
              height: image.height,
              eventSlug: current.slug,
            }))}
          />
        </section>
      )}
      <PublicFooter />
    </main>
  );
}

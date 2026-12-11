import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { deliveryUrl } from "@/features/admin/media/schemas/delivery";
import { ImpactCounter } from "@/components/impact-counter";
import {
  getFeaturedEvents,
  getImpactStats,
} from "@/server/services/event-service";

export const revalidate = 60;

export default async function Home() {
  const [stats, featured] = await Promise.all([
    getImpactStats(),
    getFeaturedEvents(),
  ]);
  const hero =
    "https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=2200&q=85";
  return (
    <main>
      <PublicHeader />
      <section className="relative min-h-[760px] overflow-hidden hero-gradient text-white md:min-h-[820px]">
        <Image
          src={hero}
          alt="Volunteers working together in their community"
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-55 mix-blend-luminosity"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(16,47,40,.94)_0%,rgba(16,47,40,.62)_58%,rgba(16,47,40,.12)_100%)]" />
        <div className="relative mx-auto flex min-h-[760px] max-w-7xl items-end px-5 pb-16 pt-32 md:min-h-[820px] md:px-8 md:pb-20">
          <div className="max-w-3xl">
            <p className="mb-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.24em] text-[#f2b89f]">
              <span className="h-px w-10 bg-[#f2b89f]" /> Community in action
            </p>
            <h1 className="text-balance text-5xl font-semibold leading-[0.96] tracking-[-0.045em] md:text-8xl">
              Time given.
              <br />
              Lives touched.
            </h1>
            <p className="mt-7 max-w-xl text-base leading-7 text-white/75 md:text-lg">
              A living archive of neighbors turning care into meaningful action
              across our community.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                href="/gallery"
                className="group inline-flex items-center gap-3 rounded-full bg-[#e66c45] px-6 py-4 text-sm font-semibold shadow-xl shadow-[#55281d]/20"
              >
                Explore the gallery{" "}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/about"
                className="rounded-full border border-white/25 bg-white/8 px-6 py-4 text-sm font-semibold backdrop-blur"
              >
                My story
              </Link>
            </div>
          </div>
          <div className="absolute bottom-16 right-8 hidden w-[42%] grid-cols-3 gap-2 rounded-2xl glass p-6 text-[#17332d] md:grid">
            <ImpactCounter value={stats.events} label="Events" />
            <ImpactCounter value={stats.hours} label="Hours" />
            <ImpactCounter value={stats.people} label="People" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
        <div className="grid gap-8 md:grid-cols-[1fr_2fr]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#e66c45]">
              Featured work
            </p>
            <h2 className="mt-3 text-4xl font-semibold tracking-tight">
              Moments that moved us forward.
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {!featured.length && (
              <p className="text-[#66766f]">
                Featured events will appear here when available.
              </p>
            )}
            {featured.slice(0, 2).map((event) => (
              <Link
                href={`/events/${event.slug}`}
                key={event.id}
                className="group relative min-h-[420px] overflow-hidden rounded-[28px]"
              >
                <Image
                  src={event.images[0] ? deliveryUrl(event.images[0]) : hero}
                  alt={event.title}
                  unoptimized
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#15352e]/95 via-transparent to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-7 text-white">
                  <span className="rounded-full bg-white/15 px-3 py-1.5 text-xs backdrop-blur">
                    {event.category?.name ?? "Community"}
                  </span>
                  <h3 className="mt-4 text-2xl font-semibold">{event.title}</h3>
                  <p className="mt-2 flex gap-4 text-sm text-white/70">
                    <span className="flex items-center gap-1.5">
                      <CalendarDays className="size-4" />
                      {new Date(event.date).getFullYear()}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MapPin className="size-4" />
                      {event.location}
                    </span>
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <PublicFooter />
    </main>
  );
}

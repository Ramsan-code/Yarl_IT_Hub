import { prisma } from "@/lib/prisma";
import type { Metadata } from "next";
import Image from "next/image";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";

export const metadata: Metadata = {
  title: "About",
  description: "The story behind Yarl Volunteer Works.",
};

export const revalidate = 60;
export default async function AboutPage() {
  const [team, testimonials] = await Promise.all([
    prisma.teamMember
      .findMany({ where: { visible: true }, orderBy: { name: "asc" } })
      .catch(() => []),
    prisma.testimonial
      .findMany({
        where: { published: true },
        orderBy: [{ order: "asc" }, { createdAt: "desc" }],
      })
      .catch(() => []),
  ]);
  return (
    <main>
      <PublicHeader />
      <section className="bg-[#17332d] px-5 pb-20 pt-36 text-white md:px-8 md:pt-44">
        <div className="mx-auto max-w-7xl">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#f2b89f]">
            Why I show up
          </p>
          <h1 className="mt-5 max-w-4xl text-5xl font-semibold tracking-tight md:text-7xl">
            Volunteerism is the practice of making hope visible.
          </h1>
        </div>
      </section>
      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-16 md:grid-cols-2 md:px-8 md:py-24">
        <div className="relative min-h-[520px] overflow-hidden rounded-[32px]">
          <Image
            src="https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?auto=format&fit=crop&w=1400&q=85"
            alt="Community volunteers sharing a moment"
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
          />
        </div>
        <div className="flex flex-col justify-center md:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#e66c45]">
            Our story
          </p>
          <h2 className="mt-4 text-4xl font-semibold tracking-tight">
            Built by neighbors, for neighbors.
          </h2>
          <div className="mt-6 space-y-5 text-base leading-7 text-[#66766f]">
            <p>
              This archive began with a simple belief: meaningful community work
              deserves to be seen, remembered, and shared.
            </p>
            <p>
              Each project brings people together around practical needs—from
              caring for coastlines and classrooms to supporting families and
              celebrating local culture.
            </p>
          </div>
        </div>
      </section>
      {team.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 pb-16 md:px-8">
          <h2 className="mb-6 text-3xl font-semibold">Meet the team</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {team.map((person) => (
              <article
                key={person.id}
                className="rounded-2xl border border-[var(--line)] bg-white p-5"
              >
                {person.photoUrl && (
                  <Image
                    src={person.photoUrl}
                    alt=""
                    width={72}
                    height={72}
                    unoptimized
                    className="mb-3 size-[72px] rounded-full object-cover"
                  />
                )}
                <h3 className="font-semibold">{person.name}</h3>
                <p className="text-sm text-[#526861]">{person.role}</p>
                <p className="mt-3">{person.bio}</p>
                {person.socials.map((href) => (
                  <a
                    key={href}
                    href={href}
                    className="mt-2 block break-all text-sm underline"
                  >
                    {new URL(href).hostname}
                  </a>
                ))}
              </article>
            ))}
          </div>
        </section>
      )}
      {testimonials.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 pb-16 md:px-8">
          <h2 className="mb-6 text-3xl font-semibold">Volunteer voices</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {testimonials.map((item) => (
              <figure
                key={item.id}
                className="rounded-2xl border border-[var(--line)] bg-white p-5"
              >
                <blockquote>
                  <p>“{item.quote}”</p>
                </blockquote>
                <figcaption className="mt-4 flex items-center gap-3 text-sm">
                  {item.avatarUrl && (
                    <Image
                      src={item.avatarUrl}
                      alt=""
                      width={40}
                      height={40}
                      unoptimized
                      className="size-10 rounded-full object-cover"
                    />
                  )}
                  <span>
                    <strong>{item.author}</strong>
                    <br />
                    {item.role} · {item.rating}/5
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
      <PublicFooter />
    </main>
  );
}

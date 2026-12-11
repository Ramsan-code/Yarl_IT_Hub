import { hash } from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    if (password.length < 12 || Buffer.byteLength(password) > 72)
      throw new Error(
        "ADMIN_PASSWORD must be at least 12 characters and at most 72 bytes.",
      );
    await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        passwordHash: await hash(password, 12),
        name: "Volunteer Coordinator",
        role: "SUPER_ADMIN",
      },
    });
  }
  if (process.env.SEED_DEMO === "0") return;

  const categories = await Promise.all(
    [
      ["Environment", "environment"],
      ["Education", "education"],
      ["Community", "community"],
    ].map(([name, slug]) =>
      prisma.category.upsert({
        where: { slug },
        update: {},
        create: { name, slug },
      }),
    ),
  );

  const environment = categories[0];
  const event = await prisma.event.upsert({
    where: { slug: "coastal-cleanup-day" },
    update: {},
    create: {
      title: "Coastal Cleanup Day",
      slug: "coastal-cleanup-day",
      description:
        "A community-led morning restoring Jaffna’s coastal habitats.",
      story:
        "Volunteers came together to remove waste, document findings, and reconnect with the shoreline. The day ended with a shared meal and commitments to keep the coast clean.",
      date: new Date("2026-08-22T08:00:00.000Z"),
      location: "Casuarina Beach, Jaffna",
      hoursVolunteered: 120,
      peopleHelped: 240,
      featured: true,
      status: "PUBLISHED",
      categoryId: environment.id,
    },
  });

  await prisma.testimonial.upsert({
    where: { id: "seed-testimonial" },
    update: {},
    create: {
      id: "seed-testimonial",
      quote:
        "This work reminded me that real change begins when neighbors show up for each other.",
      author: "Anjali Kumar",
      role: "Community Volunteer",
      featured: true,
    },
  });

  await prisma.image.createMany({
    skipDuplicates: true,
    data: [
      {
        cloudinaryPublicId: "volunteer/coastal-cleanup-day/community-1",
        url: "https://images.unsplash.com/photo-1559027615-cd4628902d4a",
        width: 1600,
        height: 1067,
        blurDataURL:
          "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='7'%3E%3Crect width='100%25' height='100%25' fill='%23b8d8cf'/%3E%3C/svg%3E",
        caption: "Volunteers gathering supplies",
        altText: "Volunteers preparing for a community cleanup",
        order: 0,
        eventId: event.id,
      },
    ],
  });

  const daysFromToday = (days: number) =>
    new Date(Date.now() + days * 86_400_000);
  const demoEvents = [
    {
      slug: "reading-circle",
      title: "Saturday Reading Circle",
      description:
        "Volunteer readers led small-group sessions for primary school students.",
      location: "Jaffna Public Library",
      date: daysFromToday(-12),
      hoursVolunteered: 36,
      peopleHelped: 48,
      categoryId: categories[1].id,
      status: "PUBLISHED" as const,
      featured: true,
    },
    {
      slug: "community-kitchen",
      title: "Community Kitchen",
      description:
        "Neighbors prepared and distributed meals with local community partners.",
      location: "Nallur, Jaffna",
      date: daysFromToday(-6),
      hoursVolunteered: 72,
      peopleHelped: 160,
      categoryId: categories[2].id,
      status: "PUBLISHED" as const,
      featured: false,
    },
    {
      slug: "school-garden-workshop",
      title: "School Garden Workshop",
      description: "Help students plant their first vegetable garden.",
      location: "Kopay, Jaffna",
      date: daysFromToday(14),
      hoursVolunteered: 0,
      peopleHelped: 0,
      categoryId: categories[0].id,
      status: "DRAFT" as const,
      featured: false,
    },
  ];

  await Promise.all([
    ...demoEvents.map((data) =>
      prisma.event.upsert({
        where: { slug: data.slug },
        create: data,
        update: {},
      }),
    ),
    prisma.teamMember.createMany({
      skipDuplicates: true,
      data: [
        {
          id: "demo-team-maya",
          name: "Maya Sivarajah",
          role: "Volunteer Coordinator",
          bio: "Coordinates neighborhood projects and welcomes new volunteers.",
          joinedAt: daysFromToday(-360),
          hours: 185,
        },
        {
          id: "demo-team-kavin",
          name: "Kavin Arul",
          role: "Gallery Photographer",
          bio: "Documents volunteer work and collects stories from community partners.",
          joinedAt: daysFromToday(-220),
          hours: 96,
        },
      ],
    }),
    prisma.message.createMany({
      skipDuplicates: true,
      data: [
        {
          id: "demo-message-school",
          name: "School Partnership",
          email: "school@example.test",
          body: "Our student club would like to help with the next beach cleanup. Could you share details?",
          status: "UNREAD",
        },
        {
          id: "demo-message-gallery",
          name: "Gallery Visitor",
          email: "visitor@example.test",
          body: "Thanks for sharing the volunteer stories. We would love to feature the reading circle in our newsletter.",
          status: "READ",
        },
      ],
    }),
  ]);
}

main().finally(() => prisma.$disconnect());

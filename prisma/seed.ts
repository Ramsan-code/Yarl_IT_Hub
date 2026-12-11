import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const categories = await Promise.all([
    ["Environment", "environment"],
    ["Education", "education"],
    ["Community", "community"],
  ].map(([name, slug]) => prisma.category.upsert({
    where: { slug },
    update: {},
    create: { name, slug },
  })));

  const environment = categories[0];
  const event = await prisma.event.upsert({
    where: { slug: "coastal-cleanup-day" },
    update: {},
    create: {
      title: "Coastal Cleanup Day",
      slug: "coastal-cleanup-day",
      description: "A community-led morning restoring Jaffna’s coastal habitats.",
      story: "Volunteers came together to remove waste, document findings, and reconnect with the shoreline. The day ended with a shared meal and commitments to keep the coast clean.",
      date: new Date("2026-08-22T08:00:00.000Z"),
      location: "Casuarina Beach, Jaffna",
      hoursVolunteered: 120,
      peopleHelped: 240,
      featured: true,
      categoryId: environment.id,
    },
  });

  await prisma.testimonial.upsert({
    where: { id: "seed-testimonial" },
    update: {},
    create: {
      id: "seed-testimonial",
      quote: "This work reminded me that real change begins when neighbors show up for each other.",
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
        blurDataURL: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='7'%3E%3Crect width='100%25' height='100%25' fill='%23b8d8cf'/%3E%3C/svg%3E",
        caption: "Volunteers gathering supplies",
        altText: "Volunteers preparing for a community cleanup",
        order: 0,
        eventId: event.id,
      },
    ],
  });
}

main().finally(() => prisma.$disconnect());

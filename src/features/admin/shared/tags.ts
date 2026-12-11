import type { Prisma } from "@prisma/client";
import { slugify } from "../events/schemas/event";

export async function connectTags(db: Prisma.TransactionClient, text: string) {
  const names = new Map<string, string>();
  for (const value of text.split(",").slice(0, 20)) {
    const name = value.trim().slice(0, 60);
    const slug = slugify(name);
    if (slug) names.set(slug, name);
  }
  const tags = await Promise.all(
    Array.from(names, ([slug, name]) =>
      db.tag.upsert({
        where: { slug },
        create: { slug, name },
        update: {},
        select: { id: true },
      }),
    ),
  );
  return tags;
}

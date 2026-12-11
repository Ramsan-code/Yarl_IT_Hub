import { z } from "zod";
import { url } from "../events/schemas/event";

const name = z.string().trim().min(1).max(140);
const optionalUrl = z
  .union([z.literal(""), url])
  .transform((value) => value || null);
const int = z.coerce.number().int().min(0).max(1_000_000);
export const icons = ["tag", "heart", "leaf", "book", "users", "star"] as const;
export const resources = z.enum(["category", "tag", "testimonial", "team"]);
export const categorySchema = z.object({
  name,
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  icon: z.enum(icons),
  order: int,
});
export const tagSchema = z.object({ name });
export const testimonialSchema = z.object({
  author: name,
  role: name,
  quote: z.string().trim().min(1).max(2000),
  avatarUrl: optionalUrl,
  published: z.boolean(),
  featured: z.boolean(),
  rating: z.coerce.number().int().min(1).max(5),
  order: int,
  eventId: z
    .string()
    .max(100)
    .transform((value) => value || null),
});
export const teamSchema = z.object({
  name,
  role: name,
  bio: z.string().trim().max(3000),
  photoUrl: optionalUrl,
  joinedAt: z.iso.date().transform((value) => new Date(value)),
  hours: int,
  visible: z.boolean(),
  socials: z
    .string()
    .max(1000)
    .transform((value) =>
      value
        .split(/[\n,]/)
        .map((item) => item.trim())
        .filter(Boolean),
    )
    .pipe(z.array(url).max(10)),
});

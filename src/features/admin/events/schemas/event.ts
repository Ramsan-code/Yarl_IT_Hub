import { z } from "zod";

export const identifier = z.string().min(1).max(100);
export const eventStatus = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]);
export const url = z.url({ protocol: /^https?$/ });
export const slugify = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80)
    .replace(/-$/, "");
const integer = z.coerce.number().int().min(0).max(2_000_000_000);
const coordinate = (max: number) =>
  z
    .union([z.literal(""), z.coerce.number().min(-max).max(max)])
    .transform((v) => (v === "" ? null : v));

export const eventSchema = z
  .object({
    id: identifier.optional(),
    updatedAt: z.iso.datetime().optional(),
    title: z.string().trim().min(1, "Enter a title.").max(160),
    slug: z.union([
      z.literal(""),
      z
        .string()
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
        .max(80),
    ]),
    description: z.string().trim().max(500),
    story: z.string().max(60_000),
    date: z.iso.date(),
    endDate: z.union([z.literal(""), z.iso.date()]),
    location: z.string().trim().max(200),
    latitude: coordinate(90),
    longitude: coordinate(180),
    categoryId: z.string().max(100),
    tags: z.string().max(500),
    partners: z.string().max(500),
    hoursVolunteered: integer,
    peopleHelped: integer,
    status: eventStatus,
    scheduledAt: z.union([z.literal(""), z.iso.datetime({ offset: true })]),
    featured: z.boolean(),
    metaTitle: z.string().max(100),
    metaDescription: z.string().max(250),
    ogImage: z.union([z.literal(""), url]),
  })
  .superRefine((value, ctx) => {
    if (value.endDate && value.endDate < value.date)
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date must follow the start date.",
      });
    if ((value.latitude === null) !== (value.longitude === null))
      ctx.addIssue({
        code: "custom",
        path: ["latitude"],
        message: "Enter both map coordinates.",
      });
    if (value.status === "PUBLISHED" && (!value.description || !value.location))
      ctx.addIssue({
        code: "custom",
        path: ["description"],
        message: "Publishing requires a summary and location.",
      });
  });

export const eventQuery = z.object({
  q: z.string().max(160).catch("").optional(),
  location: z.string().max(200).catch("").optional(),
  status: eventStatus.optional().catch(undefined),
  category: identifier.optional().catch(undefined),
  from: z.iso.date().optional().catch(undefined),
  to: z.iso.date().optional().catch(undefined),
  sort: z
    .enum([
      "title",
      "category",
      "date",
      "location",
      "hours",
      "images",
      "status",
      "views",
      "updated",
    ])
    .catch("date"),
  dir: z.enum(["asc", "desc"]).catch("desc"),
  page: z.coerce.number().int().min(1).max(100_000).catch(1),
});

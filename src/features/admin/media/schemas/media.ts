import { z } from "zod";

export const maxImageBytes = 10 * 1024 * 1024;
export const imageFormats = [
  "jpg",
  "jpeg",
  "png",
  "webp",
  "heic",
  "heif",
] as const;
export const cloudId = z
  .string()
  .regex(/^volunteer\/[a-z0-9-]+\/[a-f0-9-]{36}$/)
  .max(150);
export const imageEdit = z.object({
  caption: z.string().max(500),
  altText: z.string().max(300),
  tags: z.string().max(500),
  eventId: z.string().max(100),
  cover: z.boolean(),
  order: z.coerce.number().int().min(0).max(100_000),
  transform: z.enum([
    "",
    "a_90",
    "a_180",
    "a_270",
    "c_fill,g_auto,w_1200,h_800",
    "c_fill,g_face,w_1200,h_800",
  ]),
});

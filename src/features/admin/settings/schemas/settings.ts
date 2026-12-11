import { z } from "zod";
import { url } from "../../events/schemas/event";

const optionalUrl = z.union([z.literal(""), url]);
export const settingSchemas = {
  general: z.object({
    title: z.string().trim().min(1).max(120),
    tagline: z.string().trim().max(250),
    logo: optionalUrl,
  }),
  appearance: z.object({
    accent: z.string().regex(/^#[0-9a-f]{6}$/i),
    theme: z.enum(["system", "light", "dark"]),
  }),
  seo: z.object({
    title: z.string().trim().max(120),
    description: z.string().trim().max(250),
    image: optionalUrl,
  }),
  social: z.object({
    instagram: optionalUrl,
    facebook: optionalUrl,
    linkedin: optionalUrl,
    youtube: optionalUrl,
  }),
};
export const settingTab = z.enum([
  "general",
  "appearance",
  "seo",
  "social",
  "cloudinary",
  "users",
  "security",
  "danger",
]);
export const roleSchema = z.enum(["SUPER_ADMIN", "EDITOR", "VIEWER"]);
export const passwordSchema = z
  .string()
  .min(12, "Use at least 12 characters.")
  .refine(
    (value) => new TextEncoder().encode(value).length <= 72,
    "Use at most 72 bytes.",
  );
export const invitationToken = z.string().regex(/^[a-f0-9]{64}$/);

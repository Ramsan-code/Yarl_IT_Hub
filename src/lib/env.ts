import { z } from "zod";

const serverSchema = z.object({
  DATABASE_URL: z.string().url().optional(),
  AUTH_SECRET: z.string().min(16).optional(),
  ADMIN_EMAIL: z.string().email().optional(),
  ADMIN_PASSWORD: z.string().min(8).optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: z.string().optional(),
  NEXT_PUBLIC_APP_URL: z.string().url().optional(),
});

const result = serverSchema.safeParse(process.env);

if (!result.success && process.env.NODE_ENV === "production") {
  throw new Error(`Invalid environment: ${z.prettifyError(result.error)}`);
}

export const env = result.success ? result.data : serverSchema.partial().parse(process.env);

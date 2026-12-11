import { unstable_cache } from "next/cache";
import { z } from "zod";
import { cloudinary } from "@/lib/cloudinary";

const measure = z.object({
  usage: z.number().nonnegative(),
  limit: z.number().positive().optional(),
});
const report = z.object({
  storage: measure.optional(),
  credits: measure.optional(),
  plan: z.string().optional(),
});
const getUsage = unstable_cache(
  async () => report.parse(await cloudinary.api.usage({ timeout: 3500 })),
  ["volunteer-cloudinary-usage"],
  { revalidate: 300 },
);

export async function cloudStorage() {
  if (
    !process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  )
    return { status: "missing" as const };
  try {
    return { status: "connected" as const, ...(await getUsage()) };
  } catch {
    return { status: "unavailable" as const };
  }
}

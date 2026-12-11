import { cache } from "react";
import { prisma } from "@/lib/prisma";

export const publicSettings = cache(async () => {
  try {
    const rows = await prisma.setting.findMany({
      where: { key: { in: ["general", "seo", "social"] } },
    });
    const read = (key: string): Record<string, string> => {
      const value = rows.find((row) => row.key === key)?.value;
      return value && typeof value === "object" && !Array.isArray(value)
        ? Object.fromEntries(
            Object.entries(value).flatMap(([name, value]) =>
              typeof value === "string" && value ? [[name, value]] : [],
            ),
          )
        : {};
    };
    return {
      general: read("general"),
      seo: read("seo"),
      social: read("social"),
    };
  } catch {
    const empty: Record<string, string> = {};
    return { general: empty, seo: empty, social: empty };
  }
});

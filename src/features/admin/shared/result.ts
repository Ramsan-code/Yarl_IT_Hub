import { revalidatePath } from "next/cache";
import type { AdminRole, Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { prisma } from "@/lib/prisma";
import { AdminError, requireRole, writers } from "./permissions";

export type Result<T> =
  { success: true; data: T } | { success: false; error: string };

export async function mutate<T>(
  path: string,
  run: (db: Prisma.TransactionClient, actor: string) => Promise<T>,
  roles: AdminRole[] = writers,
): Promise<Result<T>> {
  try {
    const actor = await requireRole(roles);
    const data = await prisma.$transaction((db) => run(db, actor.id));
    revalidatePath(path);
    return { success: true, data };
  } catch (error) {
    if (error instanceof AdminError || error instanceof ZodError) {
      return {
        success: false,
        error:
          error instanceof ZodError ? error.issues[0].message : error.message,
      };
    }
    console.error("Admin mutation failed", error);
    return {
      success: false,
      error: "The change could not be saved. Please try again.",
    };
  }
}

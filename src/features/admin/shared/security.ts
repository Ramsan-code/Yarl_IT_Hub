import { createHash } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function consumeLimit(
  scope: string,
  identity: string,
  limit: number,
  minutes: number,
) {
  const windowMs = minutes * 60_000;
  const window = Math.floor(Date.now() / windowMs);
  const key = createHash("sha256")
    .update(`${scope}:${identity}:${window}`)
    .digest("hex");
  const bucket = await prisma.rateLimit.upsert({
    where: { key },
    create: { key, count: 1, expiresAt: new Date((window + 1) * windowMs) },
    update: { count: { increment: 1 } },
  });
  return bucket.count <= limit;
}

function snapshot(value: unknown): Prisma.InputJsonValue | undefined {
  return value == null ? undefined : JSON.parse(JSON.stringify(value));
}

export function audit(
  db: Prisma.TransactionClient,
  actorId: string | null,
  action: string,
  entity: string,
  entityId?: string,
  before?: unknown,
  after?: unknown,
) {
  return db.auditLog.create({
    data: {
      actorId,
      action,
      entity,
      entityId,
      before: snapshot(before),
      after: snapshot(after),
    },
  });
}

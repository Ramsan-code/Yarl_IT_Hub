import { createHmac, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { publicEventWhere } from "@/server/services/event-service";
import { consumeLimit } from "@/features/admin/shared/security";

const viewSchema = z.object({
  path: z
    .string()
    .regex(/^\/(?:gallery|about|contact|events\/[a-z0-9-]+)?$/)
    .max(150),
  referrer: z.string().max(2000),
  imageId: z.string().max(100).optional(),
});

export async function POST(request: Request) {
  const origin = new URL(request.url).origin;
  if (request.headers.get("origin") !== origin)
    return new Response(null, { status: 403 });
  const data = viewSchema.safeParse(await request.json().catch(() => null));
  if (!data.success) return new Response(null, { status: 400 });
  const secret = process.env.AUTH_SECRET;
  if (!secret) return new Response(null, { status: 204 });
  const cookies = request.headers.get("cookie") ?? "";
  const visitor =
    cookies.match(/(?:^|;\s*)volunteer_visitor=([a-f0-9-]{36})(?:;|$)/)?.[1] ??
    randomUUID();
  const pseudonym = createHmac("sha256", secret).update(visitor).digest("hex");
  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!(await consumeLimit("page-view", address ?? pseudonym, 240, 10)))
    return new Response(null, { status: 429 });
  const { path, imageId, referrer } = data.data;
  let source = "Direct";
  try {
    const url = new URL(referrer);
    if (["https:", "http:"].includes(url.protocol))
      source = url.origin === origin ? "Internal" : url.hostname.slice(0, 200);
  } catch {}
  const device = /iPad|Tablet/i.test(request.headers.get("user-agent") ?? "")
    ? "Tablet"
    : /Mobile|Android/i.test(request.headers.get("user-agent") ?? "")
      ? "Mobile"
      : "Desktop";
  await prisma.$transaction(async (db) => {
    const slug = path.startsWith("/events/")
      ? path.split("/").pop()
      : undefined;
    const image = imageId
      ? await db.image.findFirst({
          where: { id: imageId, event: publicEventWhere() },
          select: { id: true, eventId: true },
        })
      : null;
    if (imageId && !image) return;
    const event = slug
      ? await db.event.findFirst({
          where: { slug, ...publicEventWhere() },
          select: { id: true },
        })
      : null;
    if (slug && !event) return;
    if (event && !image)
      await db.$executeRaw`UPDATE "Event" SET "views" = "views" + 1 WHERE "id" = ${event.id}`;
    await db.pageView.create({
      data: {
        path,
        visitor: pseudonym,
        source,
        device,
        eventId: event?.id ?? image?.eventId,
        imageId: image?.id,
      },
    });
  });
  const response = new NextResponse(null, { status: 204 });
  response.cookies.set("volunteer_visitor", visitor, {
    maxAge: 60 * 60 * 24 * 365,
    httpOnly: true,
    secure: origin.startsWith("https:"),
    sameSite: "lax",
    path: "/",
  });
  return response;
}

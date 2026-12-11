import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { cloudinary } from "@/lib/cloudinary";
import { getAdmin, writers } from "@/features/admin/shared/permissions";
import { consumeLimit } from "@/features/admin/shared/security";
import { issueReceipt } from "@/features/admin/media/services/cloud";
import { maxImageBytes } from "@/features/admin/media/schemas/media";

const schema = z.object({
  eventId: z.string().max(100),
  bytes: z.number().int().positive().max(maxImageBytes),
});

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  const user = await getAdmin();
  if (!user || !writers.includes(user.role))
    return NextResponse.json(
      { error: "Upload access required." },
      { status: user ? 403 : 401 },
    );
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: "Invalid upload parameters." },
      { status: 400 },
    );
  if (!(await consumeLimit("upload", user.id, 60, 15)))
    return NextResponse.json(
      { error: "Upload limit reached. Try again later." },
      { status: 429 },
    );
  const { eventId } = parsed.data;
  const event = eventId
    ? await prisma.event.findFirst({
        where: { id: eventId, deletedAt: null },
        select: { slug: true },
      })
    : null;
  if (eventId && !event)
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !secret)
    return NextResponse.json(
      { error: "Cloudinary is not configured." },
      { status: 503 },
    );
  const publicId = `volunteer/${event?.slug ?? "unassigned"}/${randomUUID()}`;
  const params = {
    timestamp: Math.floor(Date.now() / 1000),
    public_id: publicId,
    overwrite: false,
    allowed_formats: "jpg,jpeg,png,webp,heic,heif",
  };
  const signature = cloudinary.utils.api_sign_request(params, secret);
  return NextResponse.json({
    params,
    signature,
    cloudName,
    apiKey,
    receipt: issueReceipt(user.id, publicId, eventId),
  });
}

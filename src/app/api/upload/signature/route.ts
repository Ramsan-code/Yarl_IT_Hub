import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { cloudinary } from "@/lib/cloudinary";

const bodySchema = z.object({
  eventSlug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid event slug" }, { status: 400 });

  const timestamp = Math.round(Date.now() / 1000);
  const folder = `volunteer/${parsed.data.eventSlug}`;
  const params = {
    timestamp,
    folder,
    eager: "w_1600,q_auto,f_auto|w_800,q_auto,f_auto",
  };

  const signature = cloudinary.utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET!);
  return NextResponse.json({ timestamp, folder, signature, cloudName: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, apiKey: process.env.CLOUDINARY_API_KEY });
}

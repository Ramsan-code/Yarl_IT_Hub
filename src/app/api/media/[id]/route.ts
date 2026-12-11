import { prisma } from "@/lib/prisma";
import { identifier } from "@/features/admin/events/schemas/event";
import { getAdmin } from "@/features/admin/shared/permissions";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await getAdmin())) return new Response(null, { status: 401 });
  const id = identifier.safeParse((await params).id);
  if (!id.success) return new Response(null, { status: 400 });
  const image = await prisma.image.findUnique({
    where: { id: id.data },
    select: { url: true },
  });
  return image
    ? Response.json(image, { headers: { "Cache-Control": "no-store" } })
    : new Response(null, { status: 404 });
}

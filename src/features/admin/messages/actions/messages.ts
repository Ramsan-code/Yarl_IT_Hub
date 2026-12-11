"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { audit, consumeLimit } from "../../shared/security";
import { mutate } from "../../shared/result";
import { identifier } from "../../events/schemas/event";
import { contactSchema, messageStatus } from "../schemas/message";

export async function submitContact(
  _state: { message: string; success: boolean },
  form: FormData,
) {
  const data = contactSchema.safeParse({
    name: form.get("name"),
    email: form.get("email"),
    body: form.get("message"),
    website: form.get("website"),
  });
  if (!data.success)
    return {
      success: false,
      message:
        "Enter your name, a valid email, and a message of 10–5,000 characters.",
    };
  const { website, ...message } = data.data;
  void website;
  try {
    const h = await headers();
    const identity =
      h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      message.email.toLowerCase();
    if (!(await consumeLimit("contact", identity, 8, 30)))
      return { success: false, message: "Please try again later." };
    await prisma.$transaction(async (db) => {
      const row = await db.message.create({ data: message });
      await audit(db, null, "CREATE", "Message", row.id, undefined, {
        status: row.status,
      });
    });
    return { success: true, message: "Your message was sent." };
  } catch (error) {
    console.error("Contact submission failed", error);
    return {
      success: false,
      message: "Your message could not be sent. Try again.",
    };
  }
}

export async function updateMessages(input: unknown) {
  return mutate("/admin/messages", async (db, actor) => {
    const { ids, status } = z
      .object({
        ids: z.array(identifier).min(1).max(100),
        status: messageStatus,
      })
      .parse(input);
    const rows = await db.message.findMany({ where: { id: { in: ids } } });
    for (const before of rows) {
      if (before.status === status) continue;
      const after = await db.message.update({
        where: { id: before.id },
        data: { status },
      });
      await audit(
        db,
        actor,
        "UPDATE",
        "Message",
        before.id,
        { status: before.status },
        { status: after.status },
      );
    }
    return rows.length;
  });
}

import { z } from "zod";

export const messageStatus = z.enum(["UNREAD", "READ", "ARCHIVED", "SPAM"]);
export const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  body: z.string().trim().min(10).max(5000),
  website: z.string().max(0),
});

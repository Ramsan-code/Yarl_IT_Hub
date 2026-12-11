import { messageStatus } from "../schemas/message";

export function messageFilter(statusValue: unknown, queryValue: unknown) {
  const status = messageStatus.catch("UNREAD").parse(statusValue);
  const q =
    typeof queryValue === "string" ? queryValue.trim().slice(0, 150) : "";
  const contains = { contains: q, mode: "insensitive" as const };
  return {
    q,
    where: {
      status,
      OR: q
        ? [{ name: contains }, { email: contains }, { body: contains }]
        : undefined,
    },
  };
}

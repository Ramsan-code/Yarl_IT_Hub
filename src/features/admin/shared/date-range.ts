import { z } from "zod";

const day = 86_400_000;
const date = z.iso.date();

export function getDateRange(
  params: { range?: string; from?: string; to?: string },
  now = new Date(),
) {
  const range = ["7", "30", "90", "365", "custom"].includes(params.range ?? "")
    ? params.range!
    : "30";
  const from = date.safeParse(params.from);
  const to = date.safeParse(params.to);
  if (
    range === "custom" &&
    from.success &&
    to.success &&
    from.data <= to.data
  ) {
    const start = new Date(from.data);
    const end = new Date(new Date(to.data).getTime() + day);
    return {
      start,
      end,
      previous: new Date(start.getTime() - (end.getTime() - start.getTime())),
      range,
    };
  }
  const days = range === "custom" ? 30 : Number(range);
  const start = new Date(now.getTime() - days * day);
  return {
    start,
    end: now,
    previous: new Date(start.getTime() - days * day),
    range,
  };
}

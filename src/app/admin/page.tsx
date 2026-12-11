import { prisma } from "@/lib/prisma";
import { CalendarDays, Clock3, ImageIcon, Users } from "lucide-react";

export default async function AdminDashboard() {
  let eventCount = 0, imageCount = 0, hours = 0;
  try {
    const [events, images, sum] = await Promise.all([
      prisma.event.count(), prisma.image.count(), prisma.event.aggregate({ _sum: { hoursVolunteered: true } }),
    ]);
    eventCount = events; imageCount = images; hours = sum._sum.hoursVolunteered ?? 0;
  } catch {}

  const stats = [
    ["Events", eventCount, CalendarDays], ["Volunteer hours", hours, Clock3], ["Images", imageCount, ImageIcon], ["People reached", "1,200", Users],
  ] as const;

  return (
    <div className="p-5 md:p-8">
      <div><p className="text-sm text-[#66766f]">Dashboard overview</p><h1 className="mt-1 text-3xl font-semibold">Good afternoon</h1></div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(([label, value, Icon]) => <article key={label} className="rounded-[20px] border border-[#17332d]/8 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm text-[#66766f]">{label}</p><span className="grid size-10 place-items-center rounded-full bg-[#edf3ef] text-[#17332d]"><Icon className="size-4" /></span></div><strong className="mt-5 block text-3xl">{value}</strong></article>)}</div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]"><section className="rounded-[20px] border border-[#17332d]/8 bg-white p-6"><h2 className="font-semibold">Recent activity</h2><div className="mt-5 space-y-3"><div className="h-14 rounded-xl bg-[#f3f5f2]" /><div className="h-14 rounded-xl bg-[#f3f5f2]" /><div className="h-14 rounded-xl bg-[#f3f5f2]" /></div></section><section className="rounded-[20px] border border-[#17332d]/8 bg-white p-6"><h2 className="font-semibold">Quick actions</h2><div className="mt-5 grid gap-3"><a href="/admin/events" className="rounded-xl bg-[#edf3ef] px-4 py-3 text-sm font-semibold">Create an event</a><a href="/admin/images" className="rounded-xl bg-[#fff1e9] px-4 py-3 text-sm font-semibold">Upload images</a></div></section></div>
    </div>
  );
}

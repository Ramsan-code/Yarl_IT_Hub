import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { CalendarDays, Gauge, Images, LogOut } from "lucide-react";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <main className="min-h-screen bg-[#f3f5f2] text-[#17332d]">
      <aside className="fixed bottom-0 left-0 top-0 z-40 hidden w-64 flex-col border-r border-[#17332d]/8 bg-[#17332d] p-5 text-white md:flex">
        <Link href="/admin" className="px-2 text-lg font-semibold">Volunteer Admin</Link>
        <nav className="mt-10 space-y-2" aria-label="Admin navigation">
          <Link href="/admin" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm hover:bg-white/10"><Gauge className="size-4" /> Overview</Link>
          <Link href="/admin/events" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm hover:bg-white/10"><CalendarDays className="size-4" /> Events</Link>
          <Link href="/admin/images" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm hover:bg-white/10"><Images className="size-4" /> Images</Link>
        </nav>
        <Link href="/" className="mt-auto flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-white/65 hover:text-white"><LogOut className="size-4" /> View public site</Link>
      </aside>
      <section className="md:ml-64"><header className="flex h-20 items-center justify-between border-b border-[#17332d]/8 bg-white/80 px-5 backdrop-blur md:px-8"><div><p className="text-xs text-[#66766f]">Administrator</p><p className="font-semibold">{session.user.name ?? "Volunteer Coordinator"}</p></div><Link href="/admin/events" className="rounded-full bg-[#e66c45] px-5 py-3 text-sm font-semibold text-white">Add event</Link></header>{children}</section>
    </main>
  );
}

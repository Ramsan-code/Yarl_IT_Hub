import Link from "next/link";
import { publicSettings } from "@/features/admin/settings/services/public-settings";
import { HeartHandshake } from "lucide-react";

export async function PublicFooter() {
  const { general, social } = await publicSettings();
  return (
    <footer className="bg-[#17332d] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 md:grid-cols-[1fr_auto] md:px-8">
        <div>
          <div className="flex items-center gap-2 font-semibold">
            <HeartHandshake className="size-5 text-[#f2a78b]" />{" "}
            {general.title ?? "Yarl Volunteer Works"}
          </div>
          <p className="mt-3 max-w-sm text-sm text-white/60">
            {general.tagline ??
              "Small acts, shared stories, lasting community impact."}
          </p>
        </div>
        <nav
          className="flex flex-wrap gap-x-7 gap-y-3 text-sm text-white/70"
          aria-label="Footer navigation"
        >
          <Link href="/gallery">Gallery</Link>
          <Link href="/about">About</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/login">Admin</Link>
          {Object.entries(social).map(([label, href]) => (
            <a className="capitalize" key={label} href={href}>
              {label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}

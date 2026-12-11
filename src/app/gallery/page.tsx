import type { Metadata } from "next";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { GalleryGrid } from "@/components/gallery-grid";

export const metadata: Metadata = { title: "Gallery", description: "Browse volunteer stories and community moments." };

export default function GalleryPage() {
  return (
    <main>
      <PublicHeader />
      <section className="bg-[#17332d] px-5 pb-16 pt-36 text-white md:px-8 md:pb-20 md:pt-44">
        <div className="mx-auto max-w-7xl">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#f2b89f]">The gallery</p>
          <h1 className="mt-4 max-w-3xl text-5xl font-semibold tracking-tight md:text-7xl">Every photograph holds a little act of hope.</h1>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-12 md:px-8 md:py-16">
        <GalleryGrid />
      </section>
      <PublicFooter />
    </main>
  );
}

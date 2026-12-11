import type { Metadata } from "next";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";

export const metadata: Metadata = { title: "Contact", description: "Connect about volunteer opportunities and collaborations." };

export default function ContactPage() {
  return (
    <main><PublicHeader />
      <section className="bg-[#17332d] px-5 pb-16 pt-36 text-white md:px-8 md:pb-20 md:pt-44"><div className="mx-auto max-w-7xl"><p className="text-xs font-bold uppercase tracking-[0.24em] text-[#f2b89f]">Start a conversation</p><h1 className="mt-5 text-5xl font-semibold tracking-tight md:text-7xl">Let’s make an impact together.</h1></div></section>
      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-16 md:grid-cols-[1fr_1.4fr] md:px-8 md:py-24">
        <div><h2 className="text-3xl font-semibold">How can we help?</h2><p className="mt-4 max-w-sm leading-7 text-[#66766f]">Reach out for collaborations, volunteer opportunities, interviews, or community partnerships.</p><a href="mailto:hello@yarlvolunteer.org" className="mt-8 inline-block rounded-full bg-[#e66c45] px-6 py-4 font-semibold text-white">hello@yarlvolunteer.org</a></div>
        <form className="grid gap-5 rounded-[28px] border border-[var(--line)] bg-white p-6 shadow-sm md:grid-cols-2 md:p-8" action="mailto:hello@yarlvolunteer.org" method="post" encType="text/plain">
          <label className="grid gap-2 text-sm font-semibold">Name<input className="rounded-xl border border-[var(--line)] px-4 py-3 font-normal" name="name" required /></label>
          <label className="grid gap-2 text-sm font-semibold">Email<input className="rounded-xl border border-[var(--line)] px-4 py-3 font-normal" name="email" type="email" required /></label>
          <label className="grid gap-2 text-sm font-semibold md:col-span-2">Message<textarea className="min-h-36 rounded-xl border border-[var(--line)] px-4 py-3 font-normal" name="message" required /></label>
          <button className="rounded-full bg-[#17332d] px-6 py-4 text-sm font-semibold text-white md:col-span-2 md:justify-self-start" type="submit">Send message</button>
        </form>
      </section>
      <PublicFooter />
    </main>
  );
}

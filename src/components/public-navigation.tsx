"use client";

/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { HeartHandshake, Menu, X } from "lucide-react";
import { useState } from "react";

const links = [
  ["Work", "/gallery"],
  ["About", "/about"],
  ["Contact", "/contact"],
];

export function PublicNavigation({
  title,
  logo,
}: {
  title?: string;
  logo?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <header className="absolute inset-x-0 top-0 z-40 border-b border-white/15 text-white">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 md:px-8">
        <Link
          href="/"
          className="flex items-center gap-2 font-semibold"
          aria-label={`${title ?? "Yarl Volunteer Works"} home`}
        >
          <span className="grid size-10 place-items-center rounded-full bg-white/12">
            {logo ? (
              <img src={logo} alt="" className="size-7 object-contain" />
            ) : (
              <HeartHandshake className="size-5" />
            )}
          </span>
          {title ? (
            <span>{title}</span>
          ) : (
            <span className="leading-tight">
              Yarl
              <br />
              <span className="text-xs font-normal text-white/70">
                Volunteer Works
              </span>
            </span>
          )}
        </Link>
        <nav
          className="hidden items-center gap-8 md:flex"
          aria-label="Main navigation"
        >
          {links.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="text-sm font-medium transition hover:text-[#f2b89f]"
            >
              {label}
            </Link>
          ))}
          <Link
            href="/gallery"
            className="rounded-full bg-[#e66c45] px-5 py-3 text-sm font-semibold shadow-lg shadow-[#7f3622]/20"
          >
            View the work
          </Link>
        </nav>
        <button
          type="button"
          className="grid size-11 place-items-center rounded-full border border-white/20 md:hidden"
          aria-expanded={open}
          aria-label="Toggle menu"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <nav
          className="glass mx-4 rounded-2xl p-4 text-[#17332d] shadow-xl md:hidden"
          aria-label="Mobile navigation"
        >
          {links.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="block rounded-xl px-4 py-3 font-medium hover:bg-[#edf4f1]"
              onClick={() => setOpen(false)}
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

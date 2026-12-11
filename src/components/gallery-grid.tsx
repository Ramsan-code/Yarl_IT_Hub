"use client";

import Image from "next/image";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { motion, MotionConfig } from "framer-motion";
import { recordView } from "./view-tracker";

export type GalleryImage = {
  id: string;
  title: string;
  category: string;
  url: string;
  caption: string;
  altText: string;
  width: number;
  height: number;
  eventSlug: string;
};

export function GalleryGrid({ items }: { items: GalleryImage[] }) {
  const [filter, setFilter] = useState("");
  const [current, setCurrent] = useState<GalleryImage>();
  const path = usePathname();
  const categories = Array.from(
    new Set(items.map((item) => item.category)),
  ).sort();
  const filtered = items.filter((item) => !filter || item.category === filter);
  if (!items.length)
    return (
      <p className="rounded-2xl border border-[var(--line)] p-10 text-center text-[#66766f]">
        No published photos yet.
      </p>
    );
  return (
    <MotionConfig reducedMotion="user">
      <div
        className="mb-8 flex flex-wrap gap-2"
        role="group"
        aria-label="Filter gallery"
      >
        {["", ...categories].map((category) => (
          <button
            key={category}
            type="button"
            aria-pressed={filter === category}
            onClick={() => setFilter(category)}
            className={`rounded-full border border-[var(--line)] px-5 py-2.5 text-sm font-semibold ${filter === category ? "bg-[#17332d] text-white" : "bg-white text-[#526a61]"}`}
          >
            {category || "All"}
          </button>
        ))}
      </div>
      <div className="columns-1 gap-5 md:columns-2 lg:columns-3">
        {filtered.map((item) => (
          <motion.button
            layout
            key={item.id}
            type="button"
            className="mb-5 block w-full break-inside-avoid overflow-hidden rounded-3xl border border-[var(--line)] bg-white text-left"
            onClick={() => {
              setCurrent(item);
              recordView(path, item.id);
            }}
          >
            <Image
              src={item.url}
              alt={item.altText || item.caption || item.title}
              width={item.width}
              height={item.height}
              unoptimized
              className="h-auto w-full object-cover"
            />
            <div className="p-4">
              <span className="text-xs text-[#526a61]">{item.category}</span>
              <p className="font-semibold">{item.caption || item.title}</p>
            </div>
          </motion.button>
        ))}
      </div>
      <Dialog.Root
        open={Boolean(current)}
        onOpenChange={(open) => {
          if (!open) setCurrent(undefined);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/75" />
          <Dialog.Content className="fixed inset-x-4 top-1/2 z-50 mx-auto max-h-[92vh] max-w-4xl -translate-y-1/2 overflow-auto rounded-2xl bg-white p-4">
            <Dialog.Title className="font-semibold">
              {current?.caption || current?.title || "Gallery image"}
            </Dialog.Title>
            <Dialog.Description className="sr-only">
              View the photograph and its volunteer event.
            </Dialog.Description>
            {current && (
              <>
                <Image
                  src={current.url}
                  alt={current.altText || current.caption || current.title}
                  width={current.width}
                  height={current.height}
                  unoptimized
                  className="my-3 max-h-[68vh] w-full object-contain"
                />
                <Link
                  className="underline"
                  href={`/events/${current.eventSlug}`}
                >
                  Read the event story
                </Link>
              </>
            )}
            <Dialog.Close className="float-right rounded border border-[var(--line)] px-3 py-1">
              Close
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </MotionConfig>
  );
}

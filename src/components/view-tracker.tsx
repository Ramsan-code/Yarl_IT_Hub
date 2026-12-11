"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export function recordView(path: string, imageId?: string) {
  if (navigator.doNotTrack === "1" || globalPrivacyControl()) return;
  void fetch("/api/views", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path, imageId, referrer: document.referrer }),
    keepalive: true,
  }).catch(() => {});
}

function globalPrivacyControl() {
  return (
    "globalPrivacyControl" in navigator &&
    navigator.globalPrivacyControl === true
  );
}

export function ViewTracker() {
  const path = usePathname();
  const last = useRef("");
  useEffect(() => {
    if (
      !/^\/(?:gallery|about|contact|events\/[a-z0-9-]+)?$/.test(path) ||
      last.current === path
    )
      return;
    last.current = path;
    recordView(path);
  }, [path]);
  return null;
}

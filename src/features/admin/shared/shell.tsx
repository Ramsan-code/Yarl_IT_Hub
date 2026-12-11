"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { motion, MotionConfig } from "framer-motion";
import { Toaster } from "sonner";
import {
  Activity,
  BarChart3,
  Bell,
  CalendarDays,
  Gauge,
  HeartHandshake,
  Image,
  Keyboard,
  Mail,
  Menu,
  PanelLeftClose,
  Search,
  Settings,
  SunMoon,
  Tags,
  Users,
  X,
} from "lucide-react";

const navigation = [
  ["Overview", "", Gauge],
  ["Events", "/events", CalendarDays],
  ["Media Library", "/media", Image],
  ["Categories", "/categories", Tags],
  ["Testimonials", "/testimonials", HeartHandshake],
  ["Volunteers / Team", "/team", Users],
  ["Messages", "/messages", Mail],
  ["Analytics", "/analytics", BarChart3],
  ["Activity Log", "/activity", Activity],
  ["Settings", "/settings", Settings],
] as const;

export function AdminShell({
  children,
  signOut,
  name,
  unread,
  canEdit,
  defaultTheme,
  accent,
}: {
  children: ReactNode;
  signOut: () => Promise<void>;
  name: string;
  unread: number;
  canEdit: boolean;
  defaultTheme: string;
  accent: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [dialog, setDialog] = useState<"menu" | "search" | "keys" | null>(null);
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState(defaultTheme);
  useEffect(() => {
    setTheme(localStorage.getItem("volunteer-admin-theme") ?? defaultTheme);
    setCollapsed(
      localStorage.getItem("volunteer-admin-sidebar") === "collapsed",
    );
  }, [defaultTheme]);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setDialog("search");
        return;
      }
      if (
        dialog ||
        event.repeat ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        (event.target instanceof HTMLElement &&
          event.target.closest("input, textarea, select, [contenteditable]"))
      )
        return;
      if (event.key === "/") {
        event.preventDefault();
        setDialog("search");
      }
      if (event.key === "?") setDialog("keys");
      if (canEdit && event.key.toLowerCase() === "n")
        router.push("/admin/events/new");
      if (canEdit && event.key.toLowerCase() === "u")
        router.push("/admin/media?upload=1");
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [canEdit, dialog, router]);

  const current =
    navigation.find(
      ([, segment]) => segment && pathname.startsWith(`/admin${segment}`),
    )?.[0] ?? "Overview";
  const links = (compact = false) =>
    navigation.map(([label, segment, Icon]) => {
      const href = `/admin${segment}`;
      const active = label === current;
      return (
        <Link
          title={compact ? label : undefined}
          aria-label={label}
          aria-current={active ? "page" : undefined}
          key={href}
          href={href}
          onClick={() => setDialog(null)}
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${active ? "bg-emerald-300/20 font-semibold text-emerald-100" : "text-emerald-50/80 hover:bg-white/10"}`}
        >
          <Icon className="size-[18px] shrink-0" />
          {!compact && label}
        </Link>
      );
    });

  const channels = accent
    .slice(1)
    .match(/../g)!
    .map((channel) => parseInt(channel, 16) / 255)
    .map((channel) =>
      channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
    );
  const luminance =
    channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  const palette = {
    "--admin-accent": accent,
    "--admin-accent-text": luminance > 0.179 ? "#000" : "#fff",
  } as CSSProperties;
  return (
    <MotionConfig reducedMotion="user">
      <div
        className="admin-ui flex min-h-screen"
        data-theme={theme}
        style={palette}
      >
        <motion.aside
          initial={false}
          animate={{ width: collapsed ? 72 : 236 }}
          className="sticky top-0 hidden h-screen shrink-0 flex-col overflow-hidden bg-[#15342c] p-3 text-white md:flex"
        >
          <Link
            href="/admin"
            aria-label="Volunteer Works"
            className="mb-7 flex h-12 items-center gap-3 whitespace-nowrap px-2"
          >
            <HeartHandshake className="size-7 shrink-0 text-emerald-200" />
            {!collapsed && (
              <span className="font-semibold">Volunteer Works</span>
            )}
          </Link>
          <nav aria-label="Admin navigation" className="grid gap-1">
            {links(collapsed)}
          </nav>
          <Link
            href="/"
            className="mt-auto rounded-lg p-2 text-sm text-emerald-100"
            title="View public site"
          >
            {collapsed ? "↗" : "View public site ↗"}
          </Link>
        </motion.aside>
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex min-h-16 items-center gap-2 border-b border-[var(--admin-line)] bg-[var(--admin-card)] px-4 sm:px-7">
            <button
              type="button"
              className="admin-icon md:hidden"
              aria-label="Open navigation"
              onClick={() => setDialog("menu")}
            >
              <Menu size={19} />
            </button>
            <button
              type="button"
              className="admin-icon hidden md:grid"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={() => {
                setCollapsed(!collapsed);
                localStorage.setItem(
                  "volunteer-admin-sidebar",
                  collapsed ? "expanded" : "collapsed",
                );
              }}
            >
              <PanelLeftClose size={18} />
            </button>
            <nav aria-label="Breadcrumb" className="mr-auto text-sm">
              <Link
                href="/admin"
                className="hidden text-[var(--admin-muted)] sm:inline"
              >
                Admin /{" "}
              </Link>
              <span>{current}</span>
            </nav>
            <button
              type="button"
              className="admin-icon"
              aria-label="Search (Ctrl or Command K)"
              onClick={() => setDialog("search")}
            >
              <Search size={18} />
            </button>
            <Link
              href="/admin/messages?status=UNREAD"
              className="admin-icon relative"
              aria-label={`${unread} unread messages`}
            >
              <Bell size={18} />
              {unread > 0 && (
                <span className="absolute right-1 top-1 size-2 rounded-full bg-orange-500" />
              )}
            </Link>
            <label className="relative grid place-items-center">
              <SunMoon size={18} className="pointer-events-none absolute" />
              <select
                aria-label="Theme"
                className="size-9 cursor-pointer opacity-0 focus-visible:opacity-100"
                value={theme}
                onChange={(event) => {
                  setTheme(event.target.value);
                  localStorage.setItem(
                    "volunteer-admin-theme",
                    event.target.value,
                  );
                }}
              >
                <option value="system">System</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </label>
            <button
              type="button"
              aria-label="Keyboard shortcuts"
              className="admin-icon hidden sm:grid"
              onClick={() => setDialog("keys")}
            >
              <Keyboard size={18} />
            </button>
            <details className="relative">
              <summary
                aria-label="User menu"
                className="grid size-9 cursor-pointer list-none place-items-center rounded-full bg-[#dceee5] text-sm font-semibold text-[#164332]"
              >
                {name.slice(0, 1).toUpperCase()}
              </summary>
              <div className="admin-card absolute right-0 mt-2 grid w-44 gap-2 p-3 text-sm">
                <strong>{name}</strong>
                <Link href="/admin/settings?tab=security">Profile</Link>
                <Link href="/admin/settings">Settings</Link>
                <form action={signOut}>
                  <button>Sign out</button>
                </form>
              </div>
            </details>
          </header>
          <main
            id="admin-content"
            className="mx-auto max-w-[1540px] p-4 sm:p-7 lg:p-9"
          >
            {children}
          </main>
        </div>
        <Dialog.Root
          open={dialog !== null}
          onOpenChange={(open) => {
            if (!open) {
              setDialog(null);
              setQuery("");
            }
          }}
        >
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-40 bg-black/55" />
            <Dialog.Content
              className={`admin-ui fixed z-50 max-h-[80vh] overflow-auto p-5 shadow-xl ${dialog === "menu" ? "inset-y-0 left-0 w-72 max-h-none !bg-[#15342c] !text-white" : "left-1/2 top-[15%] w-[min(92vw,32rem)] -translate-x-1/2 rounded-2xl"}`}
              data-theme={theme}
              style={palette}
            >
              <div className="mb-4 flex items-center justify-between">
                <Dialog.Title className="font-semibold">
                  {dialog === "menu"
                    ? "Navigation"
                    : dialog === "keys"
                      ? "Keyboard shortcuts"
                      : "Search admin"}
                </Dialog.Title>
                <Dialog.Close aria-label="Close" className="admin-icon">
                  <X size={18} />
                </Dialog.Close>
              </div>
              <Dialog.Description className="sr-only">
                Manage the Volunteer Works gallery.
              </Dialog.Description>
              {dialog === "menu" && (
                <nav
                  aria-label="Mobile admin navigation"
                  className="grid gap-1"
                >
                  {links()}
                </nav>
              )}
              {dialog === "keys" && (
                <ul className="grid gap-3 text-sm">
                  <li>Ctrl / ⌘ + K or / · Search</li>
                  {canEdit && (
                    <>
                      <li>N · New event</li>
                      <li>U · Upload images</li>
                    </>
                  )}
                  <li>? · Shortcuts</li>
                </ul>
              )}
              {dialog === "search" && (
                <div className="grid gap-2">
                  <input
                    autoFocus
                    aria-label="Search pages or events"
                    placeholder="Search pages or events…"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                  {navigation
                    .filter(([label]) =>
                      label.toLowerCase().includes(query.toLowerCase()),
                    )
                    .map(([label, segment]) => (
                      <Link
                        className="admin-button"
                        key={segment}
                        href={`/admin${segment}`}
                        onClick={() => setDialog(null)}
                      >
                        {label}
                      </Link>
                    ))}
                  {query.trim() && (
                    <Link
                      className="admin-button"
                      href={`/admin/events?q=${encodeURIComponent(query.trim())}`}
                      onClick={() => setDialog(null)}
                    >
                      Search events for “{query.trim()}”
                    </Link>
                  )}
                </div>
              )}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <Toaster richColors />
      </div>
    </MotionConfig>
  );
}

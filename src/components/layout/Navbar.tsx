"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileText, Mic, ArrowLeftRight, LayoutGrid, Menu, X } from "lucide-react";
import { SITE_NAME, TOOL_NAV_ITEMS } from "@/config/site";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

const NAV_ICONS: Record<string, typeof FileText> = {
  "/form-filler": FileText,
  "/voice-typing": Mic,
  "/transfer": ArrowLeftRight,
};

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) => {
    if (!pathname) return false;
    const clean = pathname.replace(/\/$/, "") || "/";
    return clean === href;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-15 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand */}
        <Link
          href="/"
          className="group inline-flex items-center gap-2.5 text-foreground"
          onClick={() => setMobileOpen(false)}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm transition-transform duration-150 group-hover:scale-[1.03]">
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="8" y1="13" x2="16" y2="13" />
              <line x1="8" y1="17" x2="13" y2="17" />
            </svg>
          </span>
          <span className="text-[15px] font-bold tracking-tight">{SITE_NAME}</span>
        </Link>

        {/* Centered Segmented Pill Navigation (Linear / Apple Style) */}
        <nav
          aria-label="Primary tools"
          className="hidden items-center gap-1 rounded-full border border-border bg-surface-subtle/80 p-1 md:flex"
        >
          {TOOL_NAV_ITEMS.map((item) => {
            const Icon = NAV_ICONS[item.href] ?? FileText;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-all duration-150 ${
                  active
                    ? "bg-surface text-foreground shadow-xs ring-1 ring-border"
                    : "text-foreground-muted hover:text-foreground"
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${active ? "text-accent" : ""}`}
                  strokeWidth={1.9}
                  aria-hidden="true"
                />
                <span>{item.shortLabel}</span>
              </Link>
            );
          })}
          <Link
            href="/#all-tools"
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-foreground-muted transition-all duration-150 hover:text-foreground"
          >
            <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.9} aria-hidden="true" />
            <span>All 18 Tools</span>
          </Link>
        </nav>

        {/* Right Utility Group */}
        <div className="flex items-center gap-2">
          <span
            className="hidden items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold text-foreground-secondary lg:inline-flex"
            title="All files stay locally in your browser"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
            Local Only
          </span>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-foreground-secondary transition-colors hover:bg-surface-subtle hover:text-foreground md:hidden"
          >
            {mobileOpen ? (
              <X className="h-4.5 w-4.5" strokeWidth={1.8} aria-hidden="true" />
            ) : (
              <Menu className="h-4.5 w-4.5" strokeWidth={1.8} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile tools menu"
          className="border-t border-border bg-surface px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {TOOL_NAV_ITEMS.map((item) => {
              const Icon = NAV_ICONS[item.href] ?? FileText;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-accent-soft text-accent"
                      : "text-foreground-secondary hover:bg-surface-subtle hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.9} aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            <Link
              href="/#all-tools"
              onClick={() => setMobileOpen(false)}
              className="flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-foreground-secondary transition-colors hover:bg-surface-subtle hover:text-foreground"
            >
              <LayoutGrid className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.9} aria-hidden="true" />
              <span>Browse All 18 Tools</span>
            </Link>
            <div className="mt-2 flex items-center gap-4 border-t border-border pt-2.5 text-xs font-medium text-foreground-muted">
              <Link
                href="/about"
                onClick={() => setMobileOpen(false)}
                className="py-1.5 hover:text-foreground"
              >
                About &amp; Compatibility
              </Link>
              <Link
                href="/privacy"
                onClick={() => setMobileOpen(false)}
                className="py-1.5 hover:text-foreground"
              >
                Privacy
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}

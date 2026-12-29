"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HiOutlineEllipsisVertical, HiOutlineXMark } from "react-icons/hi2";
import { ToolIcon } from "@/components/icons/ToolIcon";
import {
  ALL_TOOLS,
  ROW_1_TOOLS,
  ROW_2_TOOLS,
  type ToolDefinition,
} from "@/config/tools-registry";

function ToolStripRow({
  tools,
  activeHref,
  label,
}: {
  tools: readonly ToolDefinition[];
  activeHref: string;
  label: string;
}) {
  const activeRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({
      inline: "center",
      block: "nearest",
      behavior: "smooth",
    });
  }, [activeHref]);

  return (
    <div
      role="list"
      aria-label={label}
      className="no-scrollbar flex items-center gap-1.5 overflow-x-auto py-0.5 xl:justify-between xl:overflow-visible"
    >
      {tools.map((tool) => {
        const active = activeHref === tool.href;
        return (
          <Link
            key={tool.id}
            ref={active ? activeRef : undefined}
            role="listitem"
            href={tool.href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-[11.5px] font-semibold whitespace-nowrap transition-all duration-150 xl:flex-1 xl:px-2 ${
              active
                ? "border-accent bg-accent text-white shadow-xs"
                : "border-border bg-surface text-foreground-secondary hover:border-border-strong hover:bg-surface-subtle hover:text-foreground"
            }`}
          >
            <ToolIcon
              iconKey={tool.icon}
              className={`h-3.5 w-3.5 shrink-0 ${active ? "text-white" : "text-accent"}`}
            />
            <span>{tool.shortLabel}</span>
          </Link>
        );
      })}
    </div>
  );
}

/**
 * Desktop & Tablet (md+): Persistent 2-Row Tool Switcher (9 + 9 = 18 tools) right below Navbar.
 * Mobile (< md): Clean compact active-tool bar with a 3-dots (⋮) button that reveals all 18 tools on tap.
 */
export function ToolStripBar() {
  const pathname = usePathname();
  const cleanPath = (pathname ?? "/").replace(/\/$/, "") || "/";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [cleanPath]);

  // Option B: Keep clean Bento showcase on /, show switcher on /form-filler & every tool page
  if (cleanPath === "/" || cleanPath === "/about" || cleanPath === "/privacy") {
    return null;
  }

  const activeTool =
    ALL_TOOLS.find((t) => t.href === cleanPath) ?? ALL_TOOLS[0]!;

  return (
    <nav
      aria-label="All LocalDesk tools"
      className="border-b border-border bg-surface/85 backdrop-blur-md"
    >
      {/* Mobile Compact Bar + Three-Dots (⋮) All-Tools Menu */}
      <div className="mx-auto max-w-6xl px-4 py-2 md:hidden">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex min-w-0 items-center gap-2 rounded-lg border border-accent bg-accent px-3 py-1.5 text-xs font-semibold text-white shadow-xs">
            <ToolIcon iconKey={activeTool.icon} className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{activeTool.shortLabel}</span>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-tools-grid-menu"
            aria-label={mobileMenuOpen ? "Close tools menu" : "More tools"}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
              mobileMenuOpen
                ? "border-accent bg-accent-soft text-accent"
                : "border-border bg-surface text-foreground-secondary hover:bg-surface-subtle hover:text-foreground"
            }`}
          >
            <span>Tools</span>
            {mobileMenuOpen ? (
              <HiOutlineXMark className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <HiOutlineEllipsisVertical className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
          </button>
        </div>

        {mobileMenuOpen && (
          <div
            id="mobile-tools-grid-menu"
            className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-surface p-2 shadow-lg"
          >
            {ALL_TOOLS.map((tool) => {
              const active = cleanPath === tool.href;
              return (
                <Link
                  key={tool.id}
                  href={tool.href}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-[38px] items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "border-accent bg-accent text-white"
                      : "border-border bg-surface-subtle/60 text-foreground-secondary hover:border-border-strong hover:text-foreground"
                  }`}
                >
                  <ToolIcon
                    iconKey={tool.icon}
                    className={`h-3.5 w-3.5 shrink-0 ${active ? "text-white" : "text-accent"}`}
                  />
                  <span className="truncate">{tool.shortLabel}</span>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Desktop & Tablet Persistent 2-Row Tool Strip (9 + 9) */}
      <div className="mx-auto hidden max-w-[1220px] space-y-1.5 px-4 py-2 sm:px-6 md:block">
        <ToolStripRow
          tools={ROW_1_TOOLS}
          activeHref={cleanPath}
          label="Core and PDF tools"
        />
        <ToolStripRow
          tools={ROW_2_TOOLS}
          activeHref={cleanPath}
          label="Image, Office, and utility tools"
        />
      </div>
    </nav>
  );
}

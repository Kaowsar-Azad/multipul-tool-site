"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  Combine,
  FileImage,
  FileSpreadsheet,
  FileText,
  Hash,
  IdCard,
  ImageDown,
  Images,
  KeyRound,
  Mail,
  Mic,
  Minimize2,
  QrCode,
  Scaling,
  Scissors,
  Table2,
  UserSquare2,
} from "lucide-react";
import {
  ROW_1_TOOLS,
  ROW_2_TOOLS,
  type ToolDefinition,
  type ToolIconKey,
} from "@/config/tools-registry";

export const TOOL_ICON_MAP: Record<ToolIconKey, typeof FileText> = {
  "file-text": FileText,
  mic: Mic,
  transfer: ArrowLeftRight,
  merge: Combine,
  split: Scissors,
  minimize: Minimize2,
  "image-pdf": Images,
  "pdf-image": FileImage,
  "mail-doc": Mail,
  "id-card": IdCard,
  "user-square": UserSquare2,
  resize: Scaling,
  "image-compress": ImageDown,
  "sheet-in": FileSpreadsheet,
  "sheet-out": Table2,
  qr: QrCode,
  key: KeyRound,
  hash: Hash,
};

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
        const Icon = TOOL_ICON_MAP[tool.icon] ?? FileText;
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
            <Icon
              className={`h-3.5 w-3.5 shrink-0 ${active ? "text-white" : "text-accent"}`}
              strokeWidth={1.9}
              aria-hidden="true"
            />
            <span>{tool.shortLabel}</span>
          </Link>
        );
      })}
    </div>
  );
}

/**
 * Persistent 2-Row Tool Switcher (9 + 9 = 18 tools) rendered right below the Navbar
 * on /form-filler and all tool pages, keeping Form Filler first and selected by default.
 */
export function ToolStripBar() {
  const pathname = usePathname();
  const cleanPath = (pathname ?? "/").replace(/\/$/, "") || "/";

  // Option B: Keep clean Bento showcase on /, show 2-row strip on /form-filler & every tool page
  if (cleanPath === "/" || cleanPath === "/about" || cleanPath === "/privacy") {
    return null;
  }

  return (
    <nav
      aria-label="All LocalDesk tools"
      className="border-b border-border bg-surface/85 backdrop-blur-md"
    >
      <div className="mx-auto max-w-[1220px] space-y-1.5 px-4 py-2 sm:px-6">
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

import type { ToolDefinition } from "@/config/tools-registry";
import { ToolSeoSection } from "@/components/seo/ToolSeoSection";

interface ToolPageShellProps {
  tool: ToolDefinition;
  children: React.ReactNode;
}

export function ToolPageShell({ tool, children }: ToolPageShellProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 pb-10 sm:px-6 sm:pt-7">
      <header className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {tool.title}
          </h1>
          <p className="mt-0.5 text-xs text-foreground-muted sm:text-sm">
            {tool.tagline}
          </p>
        </div>
        <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border border-success-border bg-success-soft px-3 py-1 text-xs font-semibold whitespace-nowrap text-success">
          <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
          {tool.badge}
        </span>
      </header>

      {children}

      {tool.steps.length > 0 && (
        <ToolSeoSection
          toolName={tool.title}
          toolPath={tool.href}
          toolDescription={tool.seoDescription}
          steps={tool.steps}
          highlights={tool.highlights}
          faqs={tool.faqs}
        />
      )}
    </div>
  );
}

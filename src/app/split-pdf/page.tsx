import { buildPageMetadata } from "@/config/site";
import { getToolById } from "@/config/tools-registry";
import { ToolPageShell } from "@/components/tools/ToolPageShell";
import { SplitPdfWorkspace } from "@/components/tools/SplitPdfWorkspace";

const tool = getToolById("split-pdf");

export const metadata = buildPageMetadata({
  title: tool.seoTitle,
  description: tool.seoDescription,
  path: tool.href,
  keywords: tool.keywords,
});

export default function SplitPdfPage() {
  return (
    <ToolPageShell tool={tool}>
      <SplitPdfWorkspace />
    </ToolPageShell>
  );
}

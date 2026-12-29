import { buildPageMetadata } from "@/config/site";
import { getToolById } from "@/config/tools-registry";
import { ToolPageShell } from "@/components/tools/ToolPageShell";
import { MergePdfWorkspace } from "@/components/tools/MergePdfWorkspace";

const tool = getToolById("merge-pdf");

export const metadata = buildPageMetadata({
  title: tool.seoTitle,
  description: tool.seoDescription,
  path: tool.href,
  keywords: tool.keywords,
});

export default function MergePdfPage() {
  return (
    <ToolPageShell tool={tool}>
      <MergePdfWorkspace />
    </ToolPageShell>
  );
}

import { buildPageMetadata } from "@/config/site";
import { getToolById } from "@/config/tools-registry";
import { ToolPageShell } from "@/components/tools/ToolPageShell";
import { CompressPdfWorkspace } from "@/components/tools/CompressPdfWorkspace";

const tool = getToolById("compress-pdf");

export const metadata = buildPageMetadata({
  title: tool.seoTitle,
  description: tool.seoDescription,
  path: tool.href,
  keywords: tool.keywords,
});

export default function CompressPdfPage() {
  return (
    <ToolPageShell tool={tool}>
      <CompressPdfWorkspace />
    </ToolPageShell>
  );
}

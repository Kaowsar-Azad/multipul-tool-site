import { buildPageMetadata } from "@/config/site";
import { getToolById } from "@/config/tools-registry";
import { ToolPageShell } from "@/components/tools/ToolPageShell";
import { ImageResizerWorkspace } from "@/components/tools/ImageResizerWorkspace";

const tool = getToolById("image-resizer");

export const metadata = buildPageMetadata({
  title: tool.seoTitle,
  description: tool.seoDescription,
  path: tool.href,
  keywords: tool.keywords,
});

export default function ImageResizerPage() {
  return (
    <ToolPageShell tool={tool}>
      <ImageResizerWorkspace />
    </ToolPageShell>
  );
}

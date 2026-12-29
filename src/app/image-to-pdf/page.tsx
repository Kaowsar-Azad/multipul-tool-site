import { buildPageMetadata } from "@/config/site";
import { getToolById } from "@/config/tools-registry";
import { ToolPageShell } from "@/components/tools/ToolPageShell";
import { ImageToPdfWorkspace } from "@/components/tools/ImageToPdfWorkspace";

const tool = getToolById("image-to-pdf");

export const metadata = buildPageMetadata({
  title: tool.seoTitle,
  description: tool.seoDescription,
  path: tool.href,
  keywords: tool.keywords,
});

export default function ImageToPdfPage() {
  return (
    <ToolPageShell tool={tool}>
      <ImageToPdfWorkspace />
    </ToolPageShell>
  );
}

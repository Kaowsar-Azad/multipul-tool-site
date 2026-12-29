import { buildPageMetadata } from "@/config/site";
import { getToolById } from "@/config/tools-registry";
import { ToolPageShell } from "@/components/tools/ToolPageShell";
import { ImageCompressorWorkspace } from "@/components/tools/ImageCompressorWorkspace";

const tool = getToolById("image-compressor");

export const metadata = buildPageMetadata({
  title: tool.seoTitle,
  description: tool.seoDescription,
  path: tool.href,
  keywords: tool.keywords,
});

export default function ImageCompressorPage() {
  return (
    <ToolPageShell tool={tool}>
      <ImageCompressorWorkspace />
    </ToolPageShell>
  );
}

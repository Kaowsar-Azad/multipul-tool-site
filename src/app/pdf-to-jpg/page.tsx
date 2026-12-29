import { buildPageMetadata } from "@/config/site";
import { getToolById } from "@/config/tools-registry";
import { ToolPageShell } from "@/components/tools/ToolPageShell";
import { PdfToJpgWorkspace } from "@/components/tools/PdfToJpgWorkspace";

const tool = getToolById("pdf-to-jpg");

export const metadata = buildPageMetadata({
  title: tool.seoTitle,
  description: tool.seoDescription,
  path: tool.href,
  keywords: tool.keywords,
});

export default function PdfToJpgPage() {
  return (
    <ToolPageShell tool={tool}>
      <PdfToJpgWorkspace />
    </ToolPageShell>
  );
}

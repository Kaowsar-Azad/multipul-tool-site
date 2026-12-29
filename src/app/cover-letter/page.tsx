import { buildPageMetadata } from "@/config/site";
import { getToolById } from "@/config/tools-registry";
import { ToolPageShell } from "@/components/tools/ToolPageShell";
import { CoverLetterWorkspace } from "@/components/tools/CoverLetterWorkspace";

const tool = getToolById("cover-letter");

export const metadata = buildPageMetadata({
  title: tool.seoTitle,
  description: tool.seoDescription,
  path: tool.href,
  keywords: tool.keywords,
});

export default function CoverLetterPage() {
  return (
    <ToolPageShell tool={tool}>
      <CoverLetterWorkspace />
    </ToolPageShell>
  );
}

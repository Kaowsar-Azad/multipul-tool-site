import { buildPageMetadata } from "@/config/site";
import { getToolById } from "@/config/tools-registry";
import { ToolPageShell } from "@/components/tools/ToolPageShell";
import { ExcelToCsvWorkspace } from "@/components/tools/ExcelToCsvWorkspace";

const tool = getToolById("excel-to-csv");

export const metadata = buildPageMetadata({
  title: tool.seoTitle,
  description: tool.seoDescription,
  path: tool.href,
  keywords: tool.keywords,
});

export default function ExcelToCsvPage() {
  return (
    <ToolPageShell tool={tool}>
      <ExcelToCsvWorkspace />
    </ToolPageShell>
  );
}

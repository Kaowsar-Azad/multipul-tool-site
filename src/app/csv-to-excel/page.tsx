import { buildPageMetadata } from "@/config/site";
import { getToolById } from "@/config/tools-registry";
import { ToolPageShell } from "@/components/tools/ToolPageShell";
import { CsvToExcelWorkspace } from "@/components/tools/CsvToExcelWorkspace";

const tool = getToolById("csv-to-excel");

export const metadata = buildPageMetadata({
  title: tool.seoTitle,
  description: tool.seoDescription,
  path: tool.href,
  keywords: tool.keywords,
});

export default function CsvToExcelPage() {
  return (
    <ToolPageShell tool={tool}>
      <CsvToExcelWorkspace />
    </ToolPageShell>
  );
}

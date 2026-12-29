import { buildPageMetadata } from "@/config/site";
import { getToolById } from "@/config/tools-registry";
import { ToolPageShell } from "@/components/tools/ToolPageShell";
import { WordCounterWorkspace } from "@/components/tools/WordCounterWorkspace";

const tool = getToolById("word-counter");

export const metadata = buildPageMetadata({
  title: tool.seoTitle,
  description: tool.seoDescription,
  path: tool.href,
  keywords: tool.keywords,
});

export default function WordCounterPage() {
  return (
    <ToolPageShell tool={tool}>
      <WordCounterWorkspace />
    </ToolPageShell>
  );
}

import { buildPageMetadata } from "@/config/site";
import { getToolById } from "@/config/tools-registry";
import { ToolPageShell } from "@/components/tools/ToolPageShell";
import { PasswordGeneratorWorkspace } from "@/components/tools/PasswordGeneratorWorkspace";

const tool = getToolById("password-generator");

export const metadata = buildPageMetadata({
  title: tool.seoTitle,
  description: tool.seoDescription,
  path: tool.href,
  keywords: tool.keywords,
});

export default function PasswordGeneratorPage() {
  return (
    <ToolPageShell tool={tool}>
      <PasswordGeneratorWorkspace />
    </ToolPageShell>
  );
}

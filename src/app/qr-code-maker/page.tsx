import { buildPageMetadata } from "@/config/site";
import { getToolById } from "@/config/tools-registry";
import { ToolPageShell } from "@/components/tools/ToolPageShell";
import { QrCodeMakerWorkspace } from "@/components/tools/QrCodeMakerWorkspace";

const tool = getToolById("qr-code-maker");

export const metadata = buildPageMetadata({
  title: tool.seoTitle,
  description: tool.seoDescription,
  path: tool.href,
  keywords: tool.keywords,
});

export default function QrCodeMakerPage() {
  return (
    <ToolPageShell tool={tool}>
      <QrCodeMakerWorkspace />
    </ToolPageShell>
  );
}

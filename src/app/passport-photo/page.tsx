import { buildPageMetadata } from "@/config/site";
import { getToolById } from "@/config/tools-registry";
import { ToolPageShell } from "@/components/tools/ToolPageShell";
import { PassportPhotoWorkspace } from "@/components/tools/PassportPhotoWorkspace";

const tool = getToolById("passport-photo");

export const metadata = buildPageMetadata({
  title: tool.seoTitle,
  description: tool.seoDescription,
  path: tool.href,
  keywords: tool.keywords,
});

export default function PassportPhotoPage() {
  return (
    <ToolPageShell tool={tool}>
      <PassportPhotoWorkspace />
    </ToolPageShell>
  );
}

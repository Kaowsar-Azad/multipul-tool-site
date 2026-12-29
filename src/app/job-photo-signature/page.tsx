import { buildPageMetadata } from "@/config/site";
import { getToolById } from "@/config/tools-registry";
import { ToolPageShell } from "@/components/tools/ToolPageShell";
import { JobPhotoSignatureWorkspace } from "@/components/tools/JobPhotoSignatureWorkspace";

const tool = getToolById("job-photo-signature");

export const metadata = buildPageMetadata({
  title: tool.seoTitle,
  description: tool.seoDescription,
  path: tool.href,
  keywords: tool.keywords,
});

export default function JobPhotoSignaturePage() {
  return (
    <ToolPageShell tool={tool}>
      <JobPhotoSignatureWorkspace />
    </ToolPageShell>
  );
}

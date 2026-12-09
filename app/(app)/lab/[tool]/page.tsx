import { notFound } from "next/navigation";
import { TOOLS, toolById } from "@/components/lab/tools";
import { LabTool } from "@/components/lab/LabTool";
export function generateStaticParams() { return TOOLS.map((t) => ({ tool: t.id })); }
export default async function LabToolPage({ params }: { params: Promise<{ tool: string }> }) {
  const { tool } = await params; const t = toolById(tool); if (!t) notFound();
  return <LabTool toolId={t.id} />;
}

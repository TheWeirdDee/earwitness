import type { Metadata } from "next";
import { ExportScreen } from "@/components/export/ExportScreen";
import { exporting } from "@/content/copy";

export const metadata: Metadata = { title: exporting.title, robots: { index: false }, referrer: "no-referrer" };

export default async function Page({ params }: PageProps<"/s/[id]/export">) {
  return <ExportScreen id={(await params).id} />;
}

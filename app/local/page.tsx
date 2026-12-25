import type { Metadata } from "next";
import { LocalScreen } from "@/components/local/LocalScreen";
import { local } from "@/content/copy";

export const metadata: Metadata = { title: local.title };

export default function Page() {
  return <LocalScreen />;
}

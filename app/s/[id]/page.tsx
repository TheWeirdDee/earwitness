import type { Metadata } from "next";
import { preload } from "react-dom";
import { SessionScreen } from "@/components/session/SessionScreen";
import { review } from "@/content/copy";
import { demoFile, isDemo } from "@/lib/demos";

/** The link is the key, so it is never sent on or indexed. */
export const metadata: Metadata = { title: review.pageTitle, robots: { index: false }, referrer: "no-referrer" };

export default async function Page({ params }: PageProps<"/s/[id]">) {
  const { id } = await params;
  // An example's words are fetched along with the page's code, not after it.
  if (isDemo(id)) preload(demoFile(id), { as: "fetch", crossOrigin: "anonymous" });
  return <SessionScreen id={id} />;
}

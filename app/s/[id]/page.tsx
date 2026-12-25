import type { Metadata } from "next";
import { SessionScreen } from "@/components/session/SessionScreen";
import { review } from "@/content/copy";

/** The link is the key, so it is never sent on or indexed. */
export const metadata: Metadata = { title: review.pageTitle, robots: { index: false }, referrer: "no-referrer" };

export default async function Page({ params }: PageProps<"/s/[id]">) {
  return <SessionScreen id={(await params).id} />;
}

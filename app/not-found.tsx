import type { Metadata } from "next";
import Link from "next/link";
import { Lost } from "@/components/site/Lost";
import { outline, solid } from "@/components/site/styles";
import { lost } from "@/content/copy";

export const metadata: Metadata = { title: lost.missing.title };

export default function NotFound() {
  return (
    <Lost title={lost.missing.title} line={lost.missing.line}>
      <Link href="/new" className={solid}>{lost.start}</Link>
      <Link href="/" className={outline}>{lost.home}</Link>
    </Lost>
  );
}

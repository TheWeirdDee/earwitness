"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Lost } from "@/components/site/Lost";
import { outline, solid } from "@/components/site/styles";
import { lost } from "@/content/copy";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <Lost title={lost.broken.title} line={lost.broken.line}>
      <button type="button" onClick={() => retry()} className={solid}>{lost.retry}</button>
      <Link href="/" className={outline}>{lost.home}</Link>
    </Lost>
  );
}

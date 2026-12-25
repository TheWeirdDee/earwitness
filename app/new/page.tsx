import type { Metadata } from "next";
import { UploadScreen, type Example } from "@/components/upload/UploadScreen";
import { demos, upload } from "@/content/copy";
import { spoken } from "@/lib/format";
import { readDemo, wavePath } from "@/lib/landing";
import { coveredSeconds } from "@/lib/session/settle";

export const metadata: Metadata = { title: upload.title };

const EXAMPLES = [["demo-phone", "phone"], ["demo-pause", "pause"], ["demo-long", "long"]] as const;

export default function Page() {
  const examples = EXAMPLES.map(([id, name]): Example => {
    const { session, peaks } = readDemo(name), left = coveredSeconds(session.spans, session.durationSeconds);
    return { id, title: demos[id].title, line: demos[id].line, facts: upload.exampleFacts(spoken(session.durationSeconds), session.spans.length, spoken(left)), wave: wavePath(peaks, 110, 400, 36) };
  });
  return <UploadScreen examples={examples} />;
}

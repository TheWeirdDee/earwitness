import { exporting } from "@/content/copy";
import type { Session } from "../types";
import { methodNote, textParagraphs } from "./text";

const RED = "B83B31", GREY = "5F6168";

/** Unsettled brackets print in red so nobody mistakes them for transcript. */
export function splitUnsettled(text: string): Array<{ text: string; unsettled: boolean }> {
  return text.split(/(\[unsettled: .*?\](?=\s|$))/g).filter(Boolean)
    .map((part) => ({ text: part, unsettled: part.startsWith("[unsettled: ") }));
}

export async function toDocx(session: Session, timecodes: boolean): Promise<Blob> {
  const { Document, HeadingLevel, Packer, Paragraph, TextRun } = await import("docx");
  const doc = new Document({
    creator: "Earwitness", title: exporting.docTitle,
    styles: { default: { document: { run: { font: "Georgia", size: 23 } } } },
    sections: [{
      children: [
        new Paragraph({ text: exporting.docTitle, heading: HeadingLevel.HEADING_1, spacing: { after: 240 } }),
        ...textParagraphs(session).map((p) => new Paragraph({
          spacing: { after: 200, line: 320 },
          children: [
            ...(timecodes ? [new TextRun({ text: `${p.time}  `, font: "Consolas", size: 18, color: GREY })] : []),
            ...splitUnsettled(p.text).map((part) => new TextRun(part.unsettled ? { text: part.text, color: RED } : { text: part.text })),
          ],
        })),
        new Paragraph({ text: exporting.noteTitle, heading: HeadingLevel.HEADING_2, spacing: { before: 360, after: 120 } }),
        new Paragraph({ spacing: { line: 320 }, children: [new TextRun({ text: methodNote(session) })] }),
      ],
    }],
  });
  return Packer.toBlob(doc);
}

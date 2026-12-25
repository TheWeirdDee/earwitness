import { docs, landing, privacy, site } from "@/content/copy";
import { readEvidence } from "@/lib/landing";

export const dynamic = "force-static";

const HOME = "https://earwitness-three.vercel.app";

/** The docs page as plain text, for tools that read instead of look. */
export function GET() {
  const { accented: e } = readEvidence(), percent = (n: number, of: number) => Math.round((100 * n) / of).toString();
  const body = [
    `# ${site.name}`, `> ${site.line}`, landing.hero.line,
    `## ${docs.title}`, ...docs.steps.map((s, i) => `${i + 1}. ${s.name}. ${s.text}`),
    `## ${landing.evidence.label}`, landing.evidence.line(percent(e.caught, e.errors), percent(e.flaggedSeconds, e.seconds), e.clips), `${HOME}/evidence/results.json`,
    `## ${privacy.title}`, ...privacy.rows.map((r) => `- ${r.thing}. ${r.where}.${r.kept ? ` ${r.kept}` : ""}`),
    `## ${docs.localTitle}`, docs.localLead, docs.localCommands, ...docs.localText,
    `## ${docs.creditsTitle}`, ...docs.credits.map((c) => `- ${c.name}. ${c.use}. ${c.licence}. ${c.href}`),
    `## Pages`, ...["/new", "/evidence", "/privacy", "/docs", "/local"].map((p) => `- ${HOME}${p}`), landing.footer.repo,
  ];
  return new Response(`${body.join("\n\n")}\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

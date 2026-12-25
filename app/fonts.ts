import localFont from "next/font/local";

/** The files are in the repo, so a build never waits on a font server. Licence: app/fonts/OFL.txt */
const sans = localFont({ src: "./fonts/instrument-sans.woff2", weight: "400 700", variable: "--font-instrument", fallback: ["system-ui", "sans-serif"] });
const serif = localFont({
  src: [{ path: "./fonts/newsreader.woff2", weight: "400", style: "normal" }, { path: "./fonts/newsreader-italic.woff2", weight: "400", style: "italic" }],
  variable: "--font-newsreader", fallback: ["Georgia", "serif"], preload: false,
});
const mono = localFont({ src: "./fonts/plex-mono.woff2", weight: "400", variable: "--font-plex-mono", fallback: ["ui-monospace", "monospace"], preload: false });

export const fonts = `${sans.variable} ${serif.variable} ${mono.variable}`;

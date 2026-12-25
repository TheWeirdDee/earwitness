import type { Metadata, Viewport } from "next";
import { Archivo, IBM_Plex_Mono, Newsreader } from "next/font/google";
import type { ReactNode } from "react";
import { Header } from "@/components/site/Header";
import { landing, site } from "@/content/copy";
import "./globals.css";

const newsreader = Newsreader({ subsets: ["latin", "latin-ext"], style: ["normal", "italic"], axes: ["opsz"], variable: "--font-newsreader" });
const archivo = Archivo({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--font-archivo" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono" });

export const metadata: Metadata = {
  metadataBase: new URL("https://earwitness-three.vercel.app"),
  title: { default: `${site.name}. ${site.line}`, template: `%s | ${site.name}` },
  description: `${site.line} ${landing.hero.line}`,
  openGraph: { title: site.name, description: site.line, type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#f6f1e7" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${archivo.variable} ${newsreader.variable} ${plexMono.variable}`}>
      <body>
        <Header />
        <main id="main">{children}</main>
      </body>
    </html>
  );
}

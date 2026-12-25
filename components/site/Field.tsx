import Image from "next/image";
import sentence from "@/public/sound/sentence.webp";

/** The sentence in the hero as a spectrogram: time runs across, pitch runs up, louder is brighter. `pnpm pictures` draws it. */
export function Field({ className = "", first = false }: { className?: string; first?: boolean }) {
  return <Image src={sentence} alt="" sizes="100vw" {...(first ? { preload: true } : {})} className={className} />;
}

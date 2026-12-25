import Image, { type StaticImageData } from "next/image";
import long from "@/public/sound/long.webp";
import pause from "@/public/sound/pause.webp";
import phone from "@/public/sound/phone.webp";
import sentence from "@/public/sound/sentence.webp";

export const fields = { long, pause, phone, sentence } satisfies Record<string, StaticImageData>;

/** A spectrogram of one of the example recordings: time runs across, pitch runs up, louder is brighter. `pnpm pictures` draws them. */
export function Field({ of, className = "", first = false, sizes = "100vw", alt = "" }: { of: keyof typeof fields; className?: string; first?: boolean; sizes?: string; alt?: string }) {
  return <Image src={fields[of]} alt={alt} sizes={sizes} {...(first ? { preload: true } : {})} className={className} />;
}

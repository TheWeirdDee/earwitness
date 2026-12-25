import { CircleNotch, Pause, Play } from "@phosphor-icons/react";
import type { Player } from "./usePlayer";

/** What a play button shows: play, pause, or that the sound is still on its way. */
export function PlayGlyph({ player, size }: { player: Pick<Player, "playing" | "loading">; size?: number }) {
  if (player.loading) return <CircleNotch weight="bold" aria-hidden size={size} className="animate-spin" />;
  return player.playing ? <Pause weight="fill" aria-hidden size={size} /> : <Play weight="fill" aria-hidden size={size} />;
}

"use client";

import { useCallback, useEffect, useId } from "react";
import { usePlayer, type Player } from "../review/usePlayer";

const HUSH = "earwitness-hush", ignore = () => undefined;

/** A player that stops when another one on the page starts. */
export function useSolo(url: string, onPlayed: (time: number, seconds: number) => void = ignore): { player: Player; toggle: (from: number, to: number) => void } {
  const player = usePlayer(url, onPlayed, "metadata"), id = useId(), { pause } = player;
  useEffect(() => {
    const hush = (e: Event) => {
      if (e instanceof CustomEvent && e.detail !== id) pause();
    };
    addEventListener(HUSH, hush);
    return () => removeEventListener(HUSH, hush);
  }, [pause, id]);

  const toggle = useCallback((from: number, to: number) => {
    if (player.playing) return player.pause();
    dispatchEvent(new CustomEvent(HUSH, { detail: id }));
    player.loop({ from, to });
  }, [player, id]);
  return { player, toggle };
}

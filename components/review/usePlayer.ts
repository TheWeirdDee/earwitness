"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export interface Region { from: number; to: number }
type Listener = (time: number) => void;

/** "blocked": the browser refused to start. "failed": the audio itself didn't load. */
export type Trouble = "blocked" | "failed";

export interface Player {
  playing: boolean;
  /** Asked to play, and still waiting for sound to arrive. */
  loading: boolean;
  rate: number;
  trouble: Trouble | null;
  /** Plays a region on repeat, from its start. */
  loop(region: Region): void;
  /** Plays on from a time, with no end. */
  playFrom(time: number): void;
  seek(time: number): void;
  pause(): void;
  setRate(rate: number): void;
  now(): number;
  onTime(listener: Listener): () => void;
}

/**
 * How much audio really played between two looks at the clock. A standstill (buffering) is nothing,
 * and a jump the clock can't explain (a seek) is nothing.
 */
export function playedBetween(before: number, after: number, elapsed: number, rate: number): number {
  const moved = after - before;
  return moved > 0 && moved <= elapsed * rate + 0.35 ? moved : 0;
}

/** A wait shorter than this is not worth mentioning. */
const PATIENCE = 300;

/** One audio element. Reports the seconds of audio that played, so listening is counted and never guessed. */
export function usePlayer(url: string, onPlayed: (time: number, seconds: number) => void, preload: "auto" | "metadata" = "auto"): Player {
  const audio = useRef<HTMLAudioElement | null>(null);
  const region = useRef<Region | null>(null);
  const place = useRef(0);
  const speed = useRef(1);
  const listeners = useRef(new Set<Listener>());
  const report = useRef(onPlayed);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const [rate, setRateState] = useState(1);

  useEffect(() => {
    report.current = onPlayed;
  }, [onPlayed]);

  useEffect(() => {
    const element = new Audio();
    element.preload = preload;
    element.src = url;
    element.defaultPlaybackRate = speed.current;
    element.playbackRate = speed.current;
    if (place.current > 0) element.currentTime = place.current;
    audio.current = element;
    let frame = 0, lastClock = 0, lastTime = 0, late: ReturnType<typeof setTimeout> | undefined;
    const waiting = () => {
      clearTimeout(late);
      late = setTimeout(() => setLoading(!element.paused), PATIENCE);
    };
    const arrived = () => {
      clearTimeout(late);
      setLoading(false);
    };
    const tell = () => listeners.current.forEach((listener) => listener(element.currentTime));

    const step = () => {
      const clock = performance.now(), time = element.currentTime, area = region.current;
      if (lastClock > 0 && !element.seeking) {
        const seconds = playedBetween(lastTime, time, (clock - lastClock) / 1000, element.playbackRate);
        if (seconds > 0) report.current(time, seconds);
      }
      lastClock = clock;
      lastTime = time;
      if (area && !element.paused && time >= area.to) {
        element.currentTime = area.from;
        lastTime = area.from;
      }
      tell();
    };
    const run = () => {
      step();
      frame = requestAnimationFrame(run);
    };
    const started = () => {
      lastClock = performance.now();
      lastTime = element.currentTime;
      setTrouble(null);
      setPlaying(true);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(run);
      if (element.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) waiting();
    };
    const stopped = () => {
      // The browser reports a pause late. By then the sound may have been asked for again.
      if (!element.paused) return;
      arrived();
      cancelAnimationFrame(frame);
      step();
      lastClock = 0;
      // A loop that runs up to the end of the recording can be stopped there by the browser. It starts over like any other.
      if (element.ended && region.current) {
        element.currentTime = region.current.from;
        element.play().catch(() => setPlaying(false));
        return;
      }
      setPlaying(false);
    };
    const jumped = () => {
      lastTime = element.currentTime;
      tell();
    };
    const loaded = () => setTrouble(null);
    const broken = () => {
      arrived();
      cancelAnimationFrame(frame);
      setPlaying(false);
      setTrouble("failed");
    };
    // Hidden tabs get no animation frames. This keeps the loop and the count right there too.
    const background = () => {
      if (document.hidden) step();
    };
    const events = { play: started, pause: stopped, ended: stopped, seeked: jumped, loadedmetadata: loaded, error: broken, timeupdate: background, waiting, playing: arrived };
    for (const [name, handler] of Object.entries(events)) element.addEventListener(name, handler);
    return () => {
      arrived();
      cancelAnimationFrame(frame);
      for (const [name, handler] of Object.entries(events)) element.removeEventListener(name, handler);
      place.current = element.currentTime;
      element.pause();
      element.removeAttribute("src");
      element.load();
      audio.current = null;
      setPlaying(false);
    };
  }, [url, preload]);

  const start = useCallback((time: number) => {
    const element = audio.current;
    if (!element) return;
    element.currentTime = time;
    element.play().catch((error: unknown) => {
      // A pause that lands before playback begins is not a problem.
      if (error instanceof DOMException && error.name === "AbortError") return;
      setPlaying(false);
      setTrouble(element.error ? "failed" : "blocked");
    });
  }, []);

  const controls = useMemo(() => ({
    loop(next: Region) {
      region.current = next;
      start(next.from);
    },
    playFrom(time: number) {
      region.current = null;
      start(time);
    },
    seek(time: number) {
      region.current = null;
      if (audio.current) audio.current.currentTime = time;
      listeners.current.forEach((listener) => listener(time));
    },
    pause: () => audio.current?.pause(),
    setRate(next: number) {
      speed.current = next;
      if (audio.current) {
        audio.current.defaultPlaybackRate = next;
        audio.current.playbackRate = next;
      }
      setRateState(next);
    },
    now: () => audio.current?.currentTime ?? 0,
    onTime(listener: Listener) {
      listeners.current.add(listener);
      return () => void listeners.current.delete(listener);
    },
  }), [start]);

  return useMemo(() => ({ playing, loading, rate, trouble, ...controls }), [playing, loading, rate, trouble, controls]);
}

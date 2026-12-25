"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export interface Region { from: number; to: number }
type Listener = (time: number) => void;

export interface Player {
  playing: boolean;
  rate: number;
  failed: boolean;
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

/** One audio element. Reports real seconds spent playing, so listening is counted and never guessed. */
export function usePlayer(url: string, onPlayed: (time: number, seconds: number) => void): Player {
  const audio = useRef<HTMLAudioElement | null>(null);
  const region = useRef<Region | null>(null);
  const listeners = useRef(new Set<Listener>());
  const report = useRef(onPlayed);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [rate, setRateState] = useState(1);

  useEffect(() => {
    report.current = onPlayed;
  }, [onPlayed]);

  useEffect(() => {
    const element = new Audio();
    element.preload = "metadata";
    element.src = url;
    audio.current = element;
    let frame = 0, lastClock = 0, lastTime = 0;
    const tell = () => listeners.current.forEach((listener) => listener(element.currentTime));

    const step = () => {
      const clock = performance.now(), time = element.currentTime, area = region.current;
      // Only time in which the audio really moved counts. Buffering doesn't.
      if (!element.paused && lastClock > 0 && time > lastTime) report.current(time, Math.min(1, (clock - lastClock) / 1000));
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
      setPlaying(true);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(run);
    };
    const stopped = () => {
      cancelAnimationFrame(frame);
      step();
      lastClock = 0;
      setPlaying(false);
    };
    const broken = () => setFailed(true);
    // Hidden tabs get no animation frames. This keeps the loop and the count right there too.
    const background = () => {
      if (document.hidden) step();
    };
    element.addEventListener("play", started);
    element.addEventListener("pause", stopped);
    element.addEventListener("ended", stopped);
    element.addEventListener("seeked", tell);
    element.addEventListener("error", broken);
    element.addEventListener("timeupdate", background);
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener("error", broken);
      element.pause();
      element.removeAttribute("src");
      element.load();
      audio.current = null;
    };
  }, [url]);

  const start = useCallback((time: number) => {
    const element = audio.current;
    if (!element) return;
    element.currentTime = time;
    element.play().catch(() => setPlaying(false));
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

  return useMemo(() => ({ playing, rate, failed, ...controls }), [playing, rate, failed, controls]);
}

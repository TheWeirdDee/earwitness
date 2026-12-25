"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { PEAKS_PER_SECOND } from "@/lib/audio/constants";
import type { Span, SpeechSegment } from "@/lib/types";
import { clock } from "@/lib/format";
import type { Player } from "./usePlayer";

interface Props {
  peaks: Uint8Array;
  speech: readonly SpeechSegment[];
  spans: readonly Span[];
  from: number;
  to: number;
  height: number;
  label: string;
  selected: string | null;
  /** The zoomed view shades what lies outside the span. */
  focus?: { start: number; end: number };
  player?: Player;
}

/** Loud but rare peaks shouldn't flatten a quiet recording. */
function ceiling(peaks: Uint8Array): number {
  const counts = new Uint32Array(256);
  for (const p of peaks) counts[p] = (counts[p] ?? 0) + 1;
  let left = peaks.length * 0.01;
  for (let level = 255; level > 12; level--) {
    left -= counts[level] ?? 0;
    if (left <= 0) return level;
  }
  return 12;
}

function draw(canvas: HTMLCanvasElement, width: number, top: number, props: Props) {
  const { peaks, speech, spans, from, to, height, selected, focus } = props;
  const ratio = window.devicePixelRatio || 1, c = canvas.getContext("2d");
  if (!c || width === 0) return;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  c.scale(ratio, ratio);
  c.clearRect(0, 0, width, height);
  const style = getComputedStyle(canvas), token = (name: string) => style.getPropertyValue(`--color-${name}`).trim();
  const ink = token("ink"), red = token("correction"), blue = token("editor"), graphite = token("graphite");
  const x = (t: number) => ((t - from) / (to - from)) * width;
  const flags = focus ? 0 : 12, middle = flags + (height - flags) / 2, room = (height - flags) / 2 - 2;

  // Silence is hatched over the whole strip first, then speech wipes its part clean.
  c.strokeStyle = graphite;
  c.globalAlpha = 0.42;
  c.lineWidth = 0.8;
  c.beginPath();
  for (let i = -height; i < width; i += 6) {
    c.moveTo(i, height);
    c.lineTo(i + height - flags, flags);
  }
  c.stroke();
  c.globalAlpha = 1;
  for (const s of speech) {
    if (s.end > from && s.start < to) c.clearRect(x(s.start), 0, Math.max(0.6, x(s.end) - x(s.start)), height);
  }
  c.clearRect(0, 0, width, flags);

  const step = focus ? 3 : 2;
  for (let px = 0; px < width; px += step) {
    const start = from + (px / width) * (to - from), end = from + ((px + step) / width) * (to - from);
    // The average, not the maximum: over an hour every pixel has a loud moment somewhere.
    const first = Math.floor(start * PEAKS_PER_SECOND), until = Math.max(first + 1, Math.floor(end * PEAKS_PER_SECOND));
    let sum = 0;
    for (let i = first; i < until; i++) sum += peaks[i] ?? 0;
    const size = Math.max(0.6, Math.min(1, sum / (until - first) / top) * room), at = (start + end) / 2;
    const talking = speech.some((s) => s.start < end && s.end > start);
    const hit = focus ? spans.find((s) => s.id === selected && s.start < end && s.end > start) : undefined;
    c.fillStyle = hit ? (hit.decision ? blue : red) : talking ? ink : graphite;
    c.globalAlpha = focus && (at < focus.start || at > focus.end) ? 0.35 : 1;
    c.fillRect(px, middle - size, step - 0.8, size * 2);
  }
  c.globalAlpha = 1;
  if (focus) return;
  for (const s of [...spans].sort((a, b) => Number(a.id === selected) - Number(b.id === selected))) {
    const on = s.id === selected, wide = Math.max(on ? 2 : 1, x(s.end) - x(s.start) - (on ? 0 : 0.5));
    c.fillStyle = s.decision ? blue : red;
    c.globalAlpha = on ? 1 : 0.75;
    c.fillRect(x(s.start), on ? 0 : 3, wide, on ? 12 : 6);
    if (on) {
      c.globalAlpha = 0.2;
      c.fillRect(x(s.start), 12, wide, height - 12);
    }
  }
}

export function Wave(props: Props) {
  const { peaks, from, to, height, label, player } = props;
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), head = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const top = useMemo(() => ceiling(peaks), [peaks]);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 0));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const { speech, spans, selected, focus } = props;
  useEffect(() => {
    if (canvas.current) draw(canvas.current, width, top, { peaks, speech, spans, from, to, height, label, selected, focus });
  }, [peaks, speech, spans, from, to, height, label, selected, focus, top, width]);

  useEffect(() => {
    if (!player) return;
    const place = (time: number) => {
      const inside = time >= from && time <= to;
      if (head.current) {
        head.current.style.opacity = inside ? "1" : "0";
        head.current.style.transform = `translateX(${((time - from) / (to - from)) * width}px)`;
      }
      box.current?.setAttribute("aria-valuenow", String(Math.round(time)));
      box.current?.setAttribute("aria-valuetext", clock(time));
    };
    place(player.now());
    return player.onTime(place);
  }, [player, from, to, width]);

  if (!player) {
    return (
      <div ref={box} role="img" aria-label={label} style={{ height }}>
        <canvas ref={canvas} className="block h-full w-full" />
      </div>
    );
  }

  const seekTo = (event: PointerEvent<HTMLDivElement>) => {
    const area = event.currentTarget.getBoundingClientRect();
    player.seek(from + Math.min(1, Math.max(0, (event.clientX - area.left) / area.width)) * (to - from));
  };
  const keys = (event: KeyboardEvent) => {
    const by = { ArrowLeft: -5, ArrowRight: 5, PageDown: -30, PageUp: 30 }[event.key];
    if (by === undefined) return;
    event.preventDefault();
    player.seek(Math.min(to, Math.max(from, player.now() + by)));
  };

  return (
    <div
      ref={box} role="slider" tabIndex={0} aria-label={label} aria-valuemin={Math.round(from)} aria-valuemax={Math.round(to)} aria-valuenow={0}
      className="relative cursor-col-resize touch-pan-y select-none" style={{ height }} onKeyDown={keys}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        seekTo(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) seekTo(e);
      }}
    >
      <canvas ref={canvas} className="block h-full w-full" />
      <div ref={head} aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-0.5 bg-ink opacity-0" />
    </div>
  );
}

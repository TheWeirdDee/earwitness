"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const TYPES = [["audio/webm;codecs=opus", "webm"], ["audio/mp4", "m4a"], ["audio/ogg;codecs=opus", "ogg"]] as const;

export type RecorderState = "idle" | "recording" | "denied" | "unsupported";
interface Active { recorder: MediaRecorder; extension: string; chunks: Blob[]; release(): void }

/** Records from the microphone and reports a live level. Every way out releases the microphone. */
export function useRecorder(onLevel: (level: number) => void) {
  const [state, setState] = useState<RecorderState>("idle");
  const [seconds, setSeconds] = useState(0);
  const active = useRef<Active | null>(null);
  const level = useRef(onLevel);
  useEffect(() => {
    level.current = onLevel;
  }, [onLevel]);
  useEffect(() => () => active.current?.release(), []);

  const start = useCallback(async () => {
    const type = typeof MediaRecorder === "undefined" ? undefined : TYPES.find(([mime]) => MediaRecorder.isTypeSupported(mime));
    if (!type || !navigator.mediaDevices) return setState("unsupported");
    let stream: MediaStream;
    try {
      // Browsers clean up calls by default, and that eats quiet speech. A recording should hold what was in the room.
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
    } catch {
      return setState("denied");
    }
    const context = new AudioContext(), analyser = context.createAnalyser();
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize), began = performance.now();
    let frame = 0;
    const meter = () => {
      analyser.getFloatTimeDomainData(samples);
      level.current(Math.min(1, Math.sqrt(samples.reduce((n, x) => n + x * x, 0) / samples.length) * 5));
      frame = requestAnimationFrame(meter);
    };
    meter();
    const timer = window.setInterval(() => setSeconds(Math.floor((performance.now() - began) / 1000)), 250);
    const recorder = new MediaRecorder(stream, { mimeType: type[0], audioBitsPerSecond: 96_000 });
    const chunks: Blob[] = [];
    recorder.addEventListener("dataavailable", (event) => chunks.push(event.data));
    active.current = {
      recorder, chunks, extension: type[1],
      release: () => {
        cancelAnimationFrame(frame);
        window.clearInterval(timer);
        stream.getTracks().forEach((track) => track.stop());
        void context.close();
        active.current = null;
      },
    };
    setSeconds(0);
    setState("recording");
    recorder.start(1000);
  }, []);

  /** Ends the recording and gives back the file. Null means there was nothing in it. */
  const stop = useCallback(() => new Promise<File | null>((resolve) => {
    const current = active.current;
    if (!current) return resolve(null);
    current.recorder.addEventListener("stop", () => {
      current.release();
      setState("idle");
      const file = new File(current.chunks, `recording.${current.extension}`, { type: current.recorder.mimeType });
      resolve(file.size > 0 ? file : null);
    }, { once: true });
    current.recorder.stop();
  }), []);

  return { state, seconds, start, stop };
}

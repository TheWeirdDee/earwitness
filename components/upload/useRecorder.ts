"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MAX_BYTES } from "@/lib/api";
import { MAX_SECONDS } from "@/lib/audio/plan";

const TYPES = [["audio/webm;codecs=opus", "webm"], ["audio/mp4", "m4a"], ["audio/ogg;codecs=opus", "ogg"]] as const;

/** "asking": the browser is showing its permission prompt. "broken": the microphone couldn't be opened. */
export type RecorderState = "idle" | "asking" | "recording" | "denied" | "unsupported" | "broken";
/** Why a recording ended. "limit" and "lost" (the microphone went away) both keep what was recorded. */
export type Ending = "stopped" | "limit" | "lost";
interface Active { finish(ending: Ending | "discarded"): void; release(): void }

/** Records from the microphone and reports a live level. Every way out releases the microphone. */
export function useRecorder(onLevel: (level: number) => void, onFile: (file: File | null, ending: Ending) => void) {
  const [state, setState] = useState<RecorderState>("idle");
  const [seconds, setSeconds] = useState(0);
  const active = useRef<Active | null>(null), asking = useRef(false), gone = useRef(false);
  const level = useRef(onLevel), done = useRef(onFile);
  useEffect(() => {
    level.current = onLevel;
    done.current = onFile;
  }, [onLevel, onFile]);
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      active.current?.release();
    };
  }, []);

  const start = useCallback(async () => {
    if (asking.current || active.current) return;
    const type = typeof MediaRecorder === "undefined" ? undefined : TYPES.find(([mime]) => MediaRecorder.isTypeSupported(mime));
    if (!type || !navigator.mediaDevices) return setState("unsupported");
    asking.current = true;
    setState("asking");
    let stream: MediaStream;
    try {
      // Browsers clean up calls by default, and that eats quiet speech. A recording should hold what was in the room.
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
    } catch (error) {
      return setState(error instanceof DOMException && (error.name === "NotAllowedError" || error.name === "SecurityError") ? "denied" : "broken");
    } finally {
      asking.current = false;
    }
    const silence = () => stream.getTracks().forEach((track) => track.stop());
    // Someone may have left while the browser was still asking.
    if (gone.current) return silence();

    let frame = 0, timer = 0, bytes = 0, ending: Ending | "discarded" = "stopped";
    let context: AudioContext | null = null;
    const release = () => {
      cancelAnimationFrame(frame);
      window.clearInterval(timer);
      silence();
      void context?.close().catch(() => undefined);
      active.current = null;
    };
    try {
      context = new AudioContext();
      const analyser = context.createAnalyser(), samples = new Float32Array(analyser.fftSize), began = performance.now();
      context.createMediaStreamSource(stream).connect(analyser);
      const meter = () => {
        analyser.getFloatTimeDomainData(samples);
        level.current(Math.min(1, Math.sqrt(samples.reduce((n, x) => n + x * x, 0) / samples.length) * 5));
        frame = requestAnimationFrame(meter);
      };
      meter();
      const recorder = new MediaRecorder(stream, { mimeType: type[0], audioBitsPerSecond: 96_000 }), chunks: Blob[] = [];
      const finish = (why: Ending | "discarded") => {
        if (recorder.state === "inactive") return;
        ending = why;
        recorder.stop();
      };
      recorder.addEventListener("dataavailable", (event) => {
        chunks.push(event.data);
        bytes += event.data.size;
        if (bytes > MAX_BYTES * 0.95) finish("limit");
      });
      recorder.addEventListener("stop", () => {
        release();
        if (gone.current) return;
        setState("idle");
        if (ending === "discarded") return;
        const file = new File(chunks, `recording.${type[1]}`, { type: type[0].split(";")[0] });
        done.current(file.size > 0 ? file : null, ending);
      }, { once: true });
      stream.getAudioTracks()[0]?.addEventListener("ended", () => finish("lost"));
      timer = window.setInterval(() => {
        const passed = (performance.now() - began) / 1000;
        setSeconds(Math.floor(passed));
        if (passed >= MAX_SECONDS - 5) finish("limit");
      }, 250);
      active.current = { finish, release };
      setSeconds(0);
      recorder.start(1000);
      setState("recording");
    } catch {
      release();
      setState("broken");
    }
  }, []);

  const stop = useCallback(() => active.current?.finish("stopped"), []);
  const discard = useCallback(() => active.current?.finish("discarded"), []);
  return { state, seconds, start, stop, discard };
}

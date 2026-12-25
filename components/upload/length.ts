export type Length = { state: "known"; seconds: number } | { state: "unknown" } | { state: "unreadable" };

/** The length, if this browser can tell. Some recordings carry none, and some formats it can't open at all. */
export function lengthOf(file: Blob): Promise<Length> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file), audio = new Audio();
    const finish = (length: Length) => {
      window.clearTimeout(timer);
      audio.removeAttribute("src");
      URL.revokeObjectURL(url);
      resolve(length);
    };
    const timer = window.setTimeout(() => finish({ state: "unknown" }), 5000);
    audio.preload = "metadata";
    audio.onloadedmetadata = () => finish(Number.isFinite(audio.duration) && audio.duration > 0 ? { state: "known", seconds: audio.duration } : { state: "unknown" });
    audio.onerror = () => finish({ state: "unreadable" });
    audio.src = url;
  });
}

const running = new Map<string, Promise<Response>>();

/** Two requests for the same step share one run of it, so nothing is transcribed or paid for twice. */
export async function once(key: string, step: () => Promise<Response>): Promise<Response> {
  let run = running.get(key);
  if (!run) {
    run = step().finally(() => running.delete(key));
    running.set(key, run);
  }
  return (await run).clone();
}

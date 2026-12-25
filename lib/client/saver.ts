import type { Progress } from "../types";
import { changesFrom, merge } from "../session/progress";

/** "gone": the session was deleted or ran out, so nothing more can be saved. */
export type SaveState = "saved" | "saving" | "failed" | "gone";
export class Gone extends Error {}

/** Sends the changes and answers with everything stored, including what other tabs saved. */
export type Send = (changes: Progress) => Promise<Progress>;

const DECISION_WAIT = 2500, LISTENING_WAIT = 30_000, RETRIES = [4000, 12_000, 40_000];

/**
 * Saves one session. One request is in flight at a time, and whatever changes meanwhile goes in the next one,
 * so an old save can never land on top of a newer one.
 */
export class Saver {
  private now: Progress;
  private flight: Promise<void> | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private due = Infinity;
  private failures = 0;
  private state: SaveState = "saved";

  constructor(private stored: Progress, private readonly send: Send, private readonly onState: (state: SaveState) => void, private readonly onRemote: (progress: Progress) => void) {
    this.now = stored;
  }

  update(progress: Progress): void {
    if (this.state === "gone") return;
    this.now = progress;
    const changes = Object.entries(changesFrom(this.stored, progress));
    if (changes.length === 0) return this.flight ? undefined : this.show("saved");
    const decided = changes.some(([id, c]) => JSON.stringify(c.decision) !== JSON.stringify(this.stored[id]?.decision ?? null));
    // Listening alone waits longer. Each save is a write, and there are only so many in a month.
    if (decided && this.state !== "failed") this.show("saving");
    this.schedule(decided ? DECISION_WAIT : LISTENING_WAIT);
  }

  /** Saves at once, for leaving the page and for the retry button. */
  async flush(): Promise<boolean> {
    if (this.flight) await this.flight;
    if (this.pending()) await this.run();
    return !this.pending();
  }

  pending(): boolean {
    return this.state !== "gone" && Object.keys(changesFrom(this.stored, this.now)).length > 0;
  }

  stop(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.due = Infinity;
  }

  private show(state: SaveState) {
    if (state === this.state) return;
    this.state = state;
    this.onState(state);
  }

  private schedule(wait: number) {
    const due = Date.now() + wait;
    if (this.flight || due >= this.due) return;
    this.stop();
    this.due = due;
    this.timer = setTimeout(() => void this.run(), wait);
  }

  private run(): Promise<void> {
    this.stop();
    this.flight ??= this.once().finally(() => {
      this.flight = null;
      if (this.state !== "gone" && this.pending()) {
        if (this.state === "failed") {
          const wait = RETRIES[this.failures - 1];
          if (wait !== undefined) this.schedule(wait);
        } else this.update(this.now);
      }
    });
    return this.flight;
  }

  private async once(): Promise<void> {
    const sent = this.now, changes = changesFrom(this.stored, sent);
    if (Object.keys(changes).length === 0) return;
    this.show("saving");
    try {
      const everything = await this.send(changes);
      const before = merge(this.stored, changes);
      this.stored = everything;
      this.failures = 0;
      // What another tab changed, except where this one has moved on since.
      const mine = changesFrom(sent, this.now), theirs = Object.fromEntries(Object.entries(changesFrom(before, everything)).filter(([id]) => !(id in mine)));
      if (Object.keys(theirs).length > 0) {
        this.now = merge(this.now, theirs);
        this.onRemote(theirs);
      }
      if (!this.pending()) this.show("saved");
    } catch (error) {
      this.failures++;
      this.show(error instanceof Gone ? "gone" : "failed");
    }
  }
}

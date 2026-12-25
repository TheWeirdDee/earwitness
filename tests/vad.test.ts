import { describe, expect, it } from "vitest";
import { segmentsFromProbabilities, VAD_WINDOW } from "../lib/vad/segments";

const windows = (...runs: Array<[number, number]>) => runs.flatMap(([count, p]) => Array<number>(count).fill(p));

describe("speech segments", () => {
  it("splits at a long pause", () => {
    const p = windows([50, 0.9], [250, 0.02], [50, 0.9]);
    const found = segmentsFromProbabilities(p, p.length * VAD_WINDOW);
    expect(found).toHaveLength(2);
    expect(found[0]?.end).toBeCloseTo(1.63, 1);
    expect(found[1]?.start).toBeCloseTo(9.57, 1);
  });
  it("ignores a short dip and a click", () => {
    const p = windows([50, 0.9], [4, 0.1], [50, 0.9], [60, 0], [3, 0.9], [60, 0]);
    expect(segmentsFromProbabilities(p, p.length * VAD_WINDOW)).toHaveLength(1);
  });
  it("finds nothing in silence", () => {
    expect(segmentsFromProbabilities(windows([100, 0.01]), 100 * VAD_WINDOW)).toEqual([]);
  });
});

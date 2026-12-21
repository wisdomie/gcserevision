import { describe, expect, it } from "vitest";
import { check, FEEDBACK } from "@/lib/engine/answers/check";
import {
  BULLSEYE,
  closeness,
  distanceText,
  formatOnLine,
  numberLineOf,
  TOO_FAR,
  type EstimateSpec,
} from "@/lib/engine/answers/estimate";
import { livePoints, soloPoints } from "@/lib/engine/scoring";
import { AnswerSpecSchema } from "@/lib/engine/types";

const spec: EstimateSpec = { kind: "estimate", value: 40, min: 0, max: 100, step: 1, unit: "cm" };

describe("closeness", () => {
  it("is 1 inside the bullseye, edges included", () => {
    for (const x of [40, 41.5, 40 + BULLSEYE * 100, 40 - BULLSEYE * 100])
      expect(closeness(spec, x), String(x)).toBe(1);
  });
  it("falls evenly to 0", () => {
    const halfway = 40 + ((BULLSEYE + TOO_FAR) / 2) * 100;
    expect(closeness(spec, halfway)).toBeCloseTo(0.5);
    expect(closeness(spec, 40 + TOO_FAR * 100)).toBe(0);
    expect(closeness(spec, 100)).toBe(0);
    for (let x = 41; x <= 100; x++)
      expect(closeness(spec, x)).toBeLessThanOrEqual(closeness(spec, x - 1));
  });
  it("is the same on both sides and depends on the length of the line, not the units", () => {
    expect(closeness(spec, 30)).toBeCloseTo(closeness(spec, 50));
    const small = { ...spec, value: 0.4, max: 1, step: 0.01 };
    expect(closeness(small, 0.5)).toBeCloseTo(closeness(spec, 50));
  });
});

describe("check: estimate", () => {
  it("gives the marks inside the bullseye", () => {
    expect(check(spec, "41")).toEqual({ correct: true, marksAwarded: 1, closeness: 1 });
    expect(check(spec, "40 cm").correct).toBe(true);
  });
  it("is not correct outside it, but says how close it was", () => {
    const r = check(spec, "50");
    expect(r).toMatchObject({ correct: false, marksAwarded: 0, feedback: "You were 10 cm out" });
    expect(r.closeness).toBeGreaterThan(0);
    expect(r.closeness).toBeLessThan(1);
    expect(check(spec, "100").closeness).toBe(0);
  });
  it("rejects answers that aren't on the line", () => {
    for (const raw of ["", "abc", "-1", "101", "999999", "[1]"])
      expect(check(spec, raw), raw).toEqual({
        correct: false,
        marksAwarded: 0,
        feedback: FEEDBACK.unreadable,
      });
  });
});

describe("points for an estimate", () => {
  const live = { correct: false, marksAwarded: 0, totalMarks: 1, elapsedMs: 0 };
  it("scale with closeness in rooms and duels", () => {
    const at = (closeness: number) =>
      livePoints({ ...live, closeness, secondsPerQuestion: 30, streakAfterThisAnswer: 0 });
    expect([at(0), at(0.5), at(1)]).toEqual([0, 500, 1000]);
  });
  it("scale with closeness in solo", () => {
    const at = (closeness: number) => soloPoints({ ...live, closeness, streakAfterThisAnswer: 0 });
    expect([at(0), at(0.5), at(1)]).toEqual([0, 50, 100]);
  });
});

describe("the estimate spec", () => {
  const ok = (over: object) => AnswerSpecSchema.safeParse({ ...spec, ...over }).success;
  it("needs the answer inside the line and a small enough step", () => {
    expect(ok({})).toBe(true);
    expect(ok({ value: 0 })).toBe(false);
    expect(ok({ value: 120 })).toBe(false);
    expect(ok({ min: 100, max: 0 })).toBe(false);
    expect(ok({ step: 10 })).toBe(false);
    expect(ok({ step: 0 })).toBe(false);
  });
  it("leaves the answer out of the line sent to players", () => {
    expect(numberLineOf(spec)).toEqual({ min: 0, max: 100, step: 1, unit: "cm" });
  });
});

describe("formatOnLine", () => {
  it("puts units where they belong", () => {
    expect(formatOnLine(7.5, "cm")).toBe("7.5 cm");
    expect(formatOnLine(1200, "£")).toBe("£1,200");
    expect(formatOnLine(40, "%")).toBe("40%");
    expect(formatOnLine(-3)).toBe("−3");
    expect(formatOnLine(0.1 + 0.2)).toBe("0.3");
  });
  it("says how far out an answer was", () => {
    expect(distanceText({ ...spec, value: 12.25 }, 14.75)).toBe("2.5 cm");
  });
});

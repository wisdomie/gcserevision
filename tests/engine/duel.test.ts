import { describe, expect, it } from "vitest";
import { damageMultiplier, DUEL_HEALTH, duelProgress } from "@/lib/engine/duel";

const round = (a?: number, b?: number) =>
  new Map(Object.entries({ a, b }).filter((e): e is [string, number] => e[1] !== undefined));
const play = (...rounds: Map<string, number>[]) => duelProgress(["a", "b"], rounds);
const left = (p: ReturnType<typeof play>) => [p.health.get("a"), p.health.get("b")];

describe("damageMultiplier", () => {
  it("goes up every three questions, to at most double", () => {
    expect([0, 2, 3, 5, 6, 9, 19].map(damageMultiplier)).toEqual([1, 1, 1.5, 1.5, 2, 2, 2]);
  });
});

describe("duelProgress", () => {
  it("starts both players on full health", () => {
    expect(left(play())).toEqual([DUEL_HEALTH, DUEL_HEALTH]);
    expect(play().over).toBe(false);
  });
  it("takes the points gap from the lower scorer only", () => {
    const p = play(round(900, 600));
    expect(left(p)).toEqual([DUEL_HEALTH, DUEL_HEALTH - 300]);
    expect(Object.fromEntries(p.hits[0]!)).toEqual({ a: 0, b: 300 });
  });
  it("counts a missing answer as 0 points, and hurts nobody when level", () => {
    expect(left(play(round(700)))).toEqual([DUEL_HEALTH, DUEL_HEALTH - 700]);
    expect(left(play(round(), round(500, 500)))).toEqual([DUEL_HEALTH, DUEL_HEALTH]);
  });
  it("multiplies later hits", () => {
    const quiet = round(0, 0);
    const p = play(quiet, quiet, quiet, round(0, 301));
    expect(left(p)).toEqual([DUEL_HEALTH - 452, DUEL_HEALTH]);
  });
  it("is over at zero health, and nothing changes after that", () => {
    const p = play(...Array.from({ length: 4 }, () => round(1000, 0)), round(0, 1000));
    expect(p.over).toBe(true);
    expect(left(p)).toEqual([DUEL_HEALTH, 0]);
    expect(p.hits[4]!.get("a")).toBe(0);
  });
  it("keeps the hits from someone who has left", () => {
    const p = duelProgress(["a"], [round(200, 900)]);
    expect(p.health.get("a")).toBe(DUEL_HEALTH - 700);
  });
});

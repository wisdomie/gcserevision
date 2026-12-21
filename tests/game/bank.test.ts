import { describe, expect, it } from "vitest";
import { listGenerators } from "@/lib/engine/generators/registry";
import { check } from "@/lib/engine/answers/check";
import { createRng } from "@/lib/engine/rng";
import { bankGenerator, isBankKey, planWithBank, type BankRow } from "@/lib/game/bank";
import { planSoloSession } from "@/lib/game/solo";

const row = (id: string, topicSlug: string, over: Partial<BankRow> = {}): BankRow => ({
  id,
  slug: id,
  subjectSlug: "maths",
  topicSlug,
  tier: "both",
  calculator: "non-calc",
  boards: "all",
  difficulty: 2,
  marks: 2,
  inputType: "numeric",
  promptMd: `Question ${id}`,
  options: null,
  answerSpec: { kind: "integer", value: 1 },
  solution: { steps: ["step"], final: "1" },
  ...over,
});

describe("bankGenerator", () => {
  it("serves the stored question whatever the seed", () => {
    const gen = bankGenerator(row("q1", "fractions", { tier: "higher", boards: ["aqa"] }));
    expect(gen.key).toBe("bank:q1");
    expect(isBankKey(gen.key)).toBe(true);
    expect(gen.tiers).toEqual(["higher"]);
    expect(gen.boards).toEqual(["aqa"]);
    expect(gen.generate(createRng(1))).toEqual(gen.generate(createRng(2)));
    expect(gen.generate(createRng(1))).not.toHaveProperty("options");
  });

  it("shuffles ordering cards by the seed and keeps the answer in step", () => {
    const cards = ["Prophase", "Metaphase", "Anaphase", "Telophase"];
    const gen = bankGenerator(
      row("o1", "cell-division", {
        inputType: "order",
        options: cards,
        answerSpec: { kind: "order", order: [0, 1, 2, 3] },
      }),
    );
    const shuffles = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const q = gen.generate(createRng(seed));
      expect(q.options).not.toEqual(cards);
      expect(q.answerSpec.kind).toBe("order");
      if (q.answerSpec.kind !== "order") continue;
      expect(q.answerSpec.order.map((p) => q.options![p])).toEqual(cards);
      expect(check(q.answerSpec, JSON.stringify(q.answerSpec.order)).correct).toBe(true);
      expect(gen.generate(createRng(seed))).toEqual(q);
      shuffles.add(q.options!.join());
    }
    expect(shuffles.size).toBeGreaterThan(5);
  });
});

describe("planWithBank: seeds", () => {
  it("gives bank picks varied seeds, the same for the same game", () => {
    const bank = Array.from({ length: 10 }, (_, i) => bankGenerator(row(`s${i}`, "fractions")));
    const plan = (seed: number) =>
      planWithBank((pool, s) => planSoloSession(pool, 10, "foundation", s), [], bank, seed);
    const seeds = plan(3).map((p) => p.seed);
    expect(new Set(seeds).size).toBe(seeds.length);
    expect(seeds.every((s) => Number.isInteger(s) && s >= 0 && s < 2 ** 31)).toBe(true);
    expect(plan(3)).toEqual(plan(3));
  });
});

describe("planWithBank", () => {
  const generators = listGenerators({ topicSlugs: ["fractions", "ratio"] });
  const bank = Array.from({ length: 30 }, (_, i) =>
    bankGenerator(row(`b${i}`, i % 2 ? "fractions" : "ratio")),
  );
  const plan = (seed: number, count = 20) =>
    planWithBank(
      (pool, s) => planSoloSession(pool, count, "foundation", s),
      generators,
      bank,
      seed,
    );

  it("mixes bank questions in without letting them take over", () => {
    let bankPicks = 0;
    let total = 0;
    for (let seed = 1; seed <= 50; seed++) {
      const p = plan(seed);
      total += p.length;
      bankPicks += p.filter((q) => isBankKey(q.key)).length;
      // Every key is a real generator or a real bank question
      for (const q of p)
        expect(
          [...generators, ...bank].some((g) => g.key === q.key),
          q.key,
        ).toBe(true);
    }
    // 2 bank stand-ins among the generators of 2 topics
    expect(bankPicks / total).toBeGreaterThan(0.1);
    expect(bankPicks / total).toBeLessThan(0.4);
  });

  it("doesn't repeat a bank question in a session while there are unused ones", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const keys = plan(seed)
        .filter((q) => isBankKey(q.key))
        .map((q) => q.key);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it("is deterministic and works with only bank questions", () => {
    expect(plan(7)).toEqual(plan(7));
    const onlyBank = planWithBank((pool, s) => planSoloSession(pool, 5, "higher", s), [], bank, 3);
    expect(onlyBank.every((q) => isBankKey(q.key))).toBe(true);
  });
});

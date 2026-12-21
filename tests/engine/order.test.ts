import { describe, expect, it } from "vitest";
import { check, FEEDBACK } from "@/lib/engine/answers/check";
import { cardsToMove, parseOrder, shuffleCards } from "@/lib/engine/answers/order";
import { createRng } from "@/lib/engine/rng";
import { AnswerSpecSchema, type AnswerSpec } from "@/lib/engine/types";

// Cards shown as [C, A, D, B]; the right order is A, B, C, D
const spec: AnswerSpec = { kind: "order", order: [1, 3, 0, 2] };
const answer = (...positions: number[]) => JSON.stringify(positions);

describe("parseOrder", () => {
  it("reads each card position once", () => {
    expect(parseOrder("[2,0,1]", 3)).toEqual([2, 0, 1]);
    expect(parseOrder(" [ 0 , 1 , 2 ] ", 3)).toEqual([0, 1, 2]);
  });
  it("rejects repeats, gaps, wrong lengths and non-numbers", () => {
    for (const raw of ["[0,0,1]", "[0,1,3]", "[0,1]", "[0,1,2,3]", '["0","1","2"]', "[0.5,1,2]"])
      expect(parseOrder(raw, 3), raw).toBeNull();
    for (const raw of ["", "abc", "{}", "null", "0,1,2"])
      expect(parseOrder(raw, 3), raw).toBeNull();
  });
});

describe("cardsToMove", () => {
  const right = [0, 1, 2, 3, 4];
  it("is 0 for the right order", () => expect(cardsToMove(right, right)).toBe(0));
  it("is 1 when one card is out of place, however far it moved", () => {
    expect(cardsToMove([1, 0, 2, 3, 4], right)).toBe(1);
    expect(cardsToMove([4, 0, 1, 2, 3], right)).toBe(1);
    expect(cardsToMove([1, 2, 3, 4, 0], right)).toBe(1);
  });
  it("counts the cards outside the longest run already in order", () => {
    expect(cardsToMove([1, 0, 3, 2, 4], right)).toBe(2);
    expect(cardsToMove([4, 3, 2, 1, 0], right)).toBe(4);
  });
  it("works against any correct order", () => {
    expect(cardsToMove([1, 3, 0, 2], [1, 3, 0, 2])).toBe(0);
    expect(cardsToMove([3, 1, 0, 2], [1, 3, 0, 2])).toBe(1);
  });
});

describe("check: order", () => {
  it("gives every mark for the right order", () => {
    expect(check(spec, answer(1, 3, 0, 2), 2)).toEqual({ correct: true, marksAwarded: 2 });
  });
  it("takes a mark off for each card to move, and says how many", () => {
    expect(check(spec, answer(3, 1, 0, 2), 2)).toEqual({
      correct: false,
      marksAwarded: 1,
      feedback: "Move 1 card to get it right",
    });
    expect(check(spec, answer(3, 1, 2, 0), 2)).toEqual({
      correct: false,
      marksAwarded: 0,
      feedback: "Move 2 cards to get it right",
    });
  });
  it("needs the exact order for one mark", () => {
    const r = check(spec, answer(3, 1, 0, 2), 1);
    expect(r.correct).toBe(false);
    expect(r.marksAwarded).toBe(0);
  });
  it("leaving the cards as shown is wrong", () => {
    expect(check(spec, answer(0, 1, 2, 3), 1).correct).toBe(false);
  });
  it("can't be read when the positions don't fit the cards", () => {
    for (const raw of ["", "[1,3,0]", "[1,3,0,2,4]", "[1,1,0,2]", "C, A, D, B"])
      expect(check(spec, raw, 1)).toEqual({
        correct: false,
        marksAwarded: 0,
        feedback: FEEDBACK.unreadable,
      });
  });
});

describe("AnswerSpecSchema: order", () => {
  it("accepts each card position once, for 3 to 8 cards", () => {
    expect(AnswerSpecSchema.safeParse({ kind: "order", order: [2, 0, 1] }).success).toBe(true);
    expect(AnswerSpecSchema.safeParse({ kind: "order", order: [0, 1] }).success).toBe(false);
    expect(AnswerSpecSchema.safeParse({ kind: "order", order: [0, 0, 1] }).success).toBe(false);
    expect(AnswerSpecSchema.safeParse({ kind: "order", order: [1, 2, 3] }).success).toBe(false);
    expect(
      AnswerSpecSchema.safeParse({ kind: "order", order: [0, 1, 2, 3, 4, 5, 6, 7, 8] }).success,
    ).toBe(false);
  });
});

describe("shuffleCards", () => {
  const cards = ["first", "second", "third", "fourth"];
  it("never shows the cards already in order, and its answer puts them back", () => {
    for (let seed = 0; seed < 500; seed++) {
      const { options, order } = shuffleCards(cards, createRng(seed));
      expect(options, `seed ${seed}`).not.toEqual(cards);
      expect([...options].sort()).toEqual([...cards].sort());
      expect(order.map((p) => options[p])).toEqual(cards);
      const s: AnswerSpec = { kind: "order", order };
      expect(AnswerSpecSchema.safeParse(s).success).toBe(true);
      expect(check(s, JSON.stringify(order)).correct).toBe(true);
    }
  });
  it("is deterministic for a seed", () => {
    expect(shuffleCards(cards, createRng(7))).toEqual(shuffleCards(cards, createRng(7)));
  });
  it("handles two cards by swapping them", () => {
    for (let seed = 0; seed < 20; seed++)
      expect(shuffleCards(["a", "b"], createRng(seed)).options).toEqual(["b", "a"]);
  });
});

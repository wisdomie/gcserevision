// Ordering questions (Phase 2a). Pure.

import type { Rng } from "../types";

/** Reads `[2,0,3,1]`: each card position in 0..count-1 exactly once. Null otherwise. */
export function parseOrder(raw: string, count: number): number[] | null {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(value) || value.length !== count) return null;
  if (!value.every((v) => Number.isInteger(v) && v >= 0 && v < count)) return null;
  if (new Set(value).size !== count) return null;
  return value as number[];
}

/** Length of the longest strictly increasing run (not necessarily adjacent) in `xs`. */
function longestIncreasing(xs: readonly number[]): number {
  // Patience sorting: tails[k] is the smallest tail of an increasing run of length k + 1
  const tails: number[] = [];
  for (const x of xs) {
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (tails[mid]! < x) lo = mid + 1;
      else hi = mid;
    }
    tails[lo] = x;
  }
  return tails.length;
}

/**
 * The fewest cards that need moving to turn `answer` into `correct` (both lists
 * of card positions): every card outside the longest run already in order.
 */
export function cardsToMove(answer: readonly number[], correct: readonly number[]): number {
  const rank = new Map(correct.map((card, i) => [card, i]));
  return answer.length - longestIncreasing(answer.map((card) => rank.get(card)!));
}

/**
 * Shuffles cards given in the right order for showing to a player, and returns
 * the matching answer. The shuffled cards are never already in order.
 */
export function shuffleCards(
  inOrder: readonly string[],
  rng: Rng,
): { options: string[]; order: number[] } {
  if (inOrder.length < 2) throw new Error("shuffleCards: need at least 2 cards");
  let positions = inOrder.map((_, i) => i);
  for (let tries = 0; tries < 20 && positions.every((p, i) => p === i); tries++) {
    positions = rng.shuffle(positions);
  }
  // Still in order after 20 shuffles (vanishingly rare): swap the first two
  if (positions.every((p, i) => p === i)) [positions[0], positions[1]] = [1, 0];
  // positions[j] = which card (by correct place) is shown at position j
  const options = positions.map((p) => inOrder[p]!);
  const order = inOrder.map((_, k) => positions.indexOf(k));
  return { options, order };
}

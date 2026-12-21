// Duel health (Phase 2c). Pure. Health is worked out from the points each
// player earned on each closed question, so there is nothing extra to store.

/** Both players start with this much. */
export const DUEL_HEALTH = 4000;

/** Hits get harder as the duel goes on: ×1 for three questions, then ×1.5, then ×2. */
export function damageMultiplier(questionIndex: number): number {
  return Math.min(2, 1 + 0.5 * Math.floor(questionIndex / 3));
}

export interface DuelProgress {
  /** Health left, by player. */
  health: Map<string, number>;
  /** Health lost on each question, by player (0 for the higher scorer). */
  hits: Map<string, number>[];
  /** Someone has run out of health. */
  over: boolean;
}

/**
 * Plays out the closed questions in order. `rounds[i]` holds the points earned
 * on question i; a player missing from a round scored 0. The lower scorer
 * loses the points gap times the multiplier.
 */
export function duelProgress(
  playerIds: readonly string[],
  rounds: readonly ReadonlyMap<string, number>[],
): DuelProgress {
  // Someone who left still has the points they earned, so their hits still count
  const ids = [...new Set([...playerIds, ...rounds.flatMap((r) => [...r.keys()])])];
  const health = new Map(ids.map((id) => [id, DUEL_HEALTH]));
  let over = false;
  const hits = rounds.map((round, i) => {
    const best = Math.max(0, ...round.values());
    const lost = new Map<string, number>();
    for (const id of ids) {
      const gap = best - (round.get(id) ?? 0);
      const damage = over ? 0 : Math.round(gap * damageMultiplier(i));
      lost.set(id, damage);
      health.set(id, Math.max(0, health.get(id)! - damage));
    }
    over ||= [...health.values()].some((h) => h === 0);
    return lost;
  });
  return { health, hits, over };
}

// Topic strengths and weaknesses from topic_stats (PLAN.md M4). Pure.

export interface TopicStat {
  slug: string;
  name: string;
  /** The topic's subject, for practice links (maths when not given). */
  subject?: string;
  attempts: number;
  correct: number;
}

export interface RankedTopic extends TopicStat {
  /** 0–1 */
  accuracy: number;
}

/** Fewer attempts than this and a topic isn't judged yet. */
export const MIN_ATTEMPTS = 3;

export interface TopicReport {
  strongest: RankedTopic[];
  weakest: RankedTopic[];
  /** Topics tried but not enough to judge. */
  needMorePractice: RankedTopic[];
  all: RankedTopic[];
}

/**
 * Ranks topics by accuracy. Strongest and weakest only use topics with enough
 * attempts, and a topic never appears in both lists. Ties break on more
 * attempts (more evidence), then name.
 */
export function topicReport(
  stats: readonly TopicStat[],
  count = 3,
  minAttempts = MIN_ATTEMPTS,
): TopicReport {
  const all = stats
    .filter((s) => s.attempts > 0)
    .map((s) => ({ ...s, accuracy: Math.min(1, s.correct / s.attempts) }));
  const judged = all.filter((s) => s.attempts >= minAttempts);

  const byStrength = [...judged].sort(
    (a, b) => b.accuracy - a.accuracy || b.attempts - a.attempts || a.name.localeCompare(b.name),
  );
  const half = Math.min(count, Math.ceil(byStrength.length / 2));
  const strongest = byStrength.slice(0, half);
  const strongSlugs = new Set(strongest.map((s) => s.slug));
  const weakest = [...judged]
    .filter((s) => !strongSlugs.has(s.slug))
    .sort(
      (a, b) => a.accuracy - b.accuracy || b.attempts - a.attempts || a.name.localeCompare(b.name),
    )
    .slice(0, count);

  return {
    strongest,
    weakest,
    needMorePractice: all
      .filter((s) => s.attempts < minAttempts)
      .sort((a, b) => a.name.localeCompare(b.name)),
    all: [...all].sort((a, b) => a.name.localeCompare(b.name)),
  };
}

export interface SubjectProgress {
  /** Topics the player can practise at their tier, board and course. */
  total: number;
  /** How many of those they have answered at least one question on. */
  practised: number;
  /** 0–1 over every answer in those topics; null until there are enough to judge. */
  accuracy: number | null;
}

/** How much of a subject a player has covered, and how well they are doing. */
export function subjectProgress(
  availableSlugs: readonly string[],
  stats: readonly Pick<TopicStat, "slug" | "attempts" | "correct">[],
): SubjectProgress {
  const available = new Set(availableSlugs);
  const tried = stats.filter((s) => s.attempts > 0 && available.has(s.slug));
  const attempts = tried.reduce((n, s) => n + s.attempts, 0);
  const correct = tried.reduce((n, s) => n + s.correct, 0);
  return {
    total: available.size,
    practised: tried.length,
    accuracy: attempts >= MIN_ATTEMPTS ? Math.min(1, correct / attempts) : null,
  };
}

/** "3 of 33 topics tried, 67% right" */
export function progressText({ total, practised, accuracy }: SubjectProgress): string {
  if (practised === 0) return `${total} topics to try`;
  const topics = `${practised} of ${total} topics tried`;
  return accuracy === null ? topics : `${topics}, ${percent(accuracy)} right`;
}

export const percent = (accuracy: number) => `${Math.round(accuracy * 100)}%`;

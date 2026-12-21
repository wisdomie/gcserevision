import type { SubjectSlug } from "@/lib/game/subjects";

/**
 * How each subject looks: a two-letter badge and a colour with a darker edge.
 * White text on every colour passes WCAG AA (4.5:1 or more).
 */
export const SUBJECT_STYLE: Record<SubjectSlug, { badge: string; bg: string; edge: string }> = {
  maths: { badge: "Ma", bg: "#1f5bd8", edge: "#153f9c" },
  biology: { badge: "Bi", bg: "#1a7f4b", edge: "#11592f" },
};

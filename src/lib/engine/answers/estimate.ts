// Number-line questions (Phase 2b): the closer the answer, the more it earns. Pure.

import type { AnswerSpec, NumberLine } from "../types";

export type EstimateSpec = Extract<AnswerSpec, { kind: "estimate" }>;

/** Within this share of the line, an answer counts as fully right. */
export const BULLSEYE = 0.03;
/** This share of the line away or further, an answer earns nothing. */
export const TOO_FAR = 0.25;

/** The line to answer on, without the answer: safe to send to the client. */
export function numberLineOf({ min, max, step, unit }: EstimateSpec): NumberLine {
  return { min, max, step, ...(unit ? { unit } : {}) };
}

/** 1 inside the bullseye, falling evenly to 0 at TOO_FAR. */
export function closeness(spec: EstimateSpec, answer: number): number {
  const off = Math.abs(answer - spec.value) / (spec.max - spec.min);
  // The tiny allowance keeps an answer exactly on the edge of the bullseye inside it
  if (off <= BULLSEYE + 1e-9) return 1;
  return Math.max(0, 1 - (off - BULLSEYE) / (TOO_FAR - BULLSEYE));
}

/** "7.5 cm", "40%", "£1,200": a value on the line with its unit. */
export function formatOnLine(value: number, unit?: string): string {
  const n = value.toLocaleString("en-GB", { maximumFractionDigits: 6 }).replace("-", "−");
  if (!unit) return n;
  if (unit === "£") return `£${n}`;
  return unit === "%" || unit === "°" ? `${n}${unit}` : `${n} ${unit}`;
}

/** How far out an answer was, to a readable precision. */
export function distanceText(spec: EstimateSpec, answer: number): string {
  return formatOnLine(Number(Math.abs(answer - spec.value).toPrecision(2)), spec.unit);
}

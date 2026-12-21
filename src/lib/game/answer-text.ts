// A player's own answer in words, for showing it back to them. Pure.
import { parseOrder } from "@/lib/engine/answers/order";
import type { PublicQuestion } from "@/lib/engine/types";

/** Picked options come back as their text rather than the positions that were sent. */
export function answerText(q: Pick<PublicQuestion, "inputType" | "options">, raw: string): string {
  if (!q.options) return raw;
  if (q.inputType === "mcq") return q.options[Number(raw)] ?? raw;
  const order = parseOrder(raw, q.options.length);
  return order ? order.map((i) => q.options![i]).join(" → ") : raw;
}

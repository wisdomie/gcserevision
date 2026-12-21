import type { ReactNode } from "react";

/**
 * The bar above a question: "Question 3 of 10", a dot per question, the score
 * and (optionally) the timer. The dots are decoration; the text says it all.
 */
export function GameHud({
  index,
  total,
  score,
  timer,
}: {
  /** Zero-based index of the current question */
  index: number;
  total: number;
  score?: number;
  timer?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <p className="font-display text-sm font-extrabold">
          Question {index + 1} of {total}
        </p>
        {score !== undefined && (
          <p
            aria-live="polite"
            className="bg-foreground/10 font-display flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-extrabold tabular-nums"
          >
            <span aria-hidden="true" className="text-accent">
              ★
            </span>
            <span className="sr-only">Score: </span>
            {score.toLocaleString("en-GB")}
          </p>
        )}
      </div>
      {total > 0 && (
        <div aria-hidden="true" className="flex gap-1">
          {Array.from({ length: total }, (_, i) => (
            <span
              key={i}
              className={`h-2 flex-1 rounded-full ${i < index ? "bg-foreground/80" : i === index ? "bg-go" : "bg-foreground/20"}`}
            />
          ))}
        </div>
      )}
      {timer}
    </div>
  );
}

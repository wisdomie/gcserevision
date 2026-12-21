import { BULLSEYE, formatOnLine } from "@/lib/engine/answers/estimate";
import type { NumberLine } from "@/lib/engine/types";

/** After marking: the player's mark and the answer on the same line, with the bullseye shaded. */
export function NumberLineResult({
  line,
  answer,
  mine,
}: {
  line: NumberLine;
  answer: number;
  /** null if the player didn't answer */
  mine: number | null;
}) {
  const { min, max, unit } = line;
  const at = (x: number) => Math.min(100, Math.max(0, ((x - min) / (max - min)) * 100));
  const left = Math.max(0, at(answer) - BULLSEYE * 100);
  const right = Math.min(100, at(answer) + BULLSEYE * 100);
  return (
    <figure className="flex flex-col gap-2">
      <div aria-hidden="true" className="px-3">
        <div className="relative h-12">
          <span className="bg-border absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 rounded-full" />
          <span
            className="bg-success/40 absolute top-1/2 h-8 -translate-y-1/2 rounded-lg"
            style={{ left: `${left}%`, width: `${right - left}%` }}
          />
          <span
            className="bg-success absolute top-1/2 h-10 w-1.5 -translate-1/2 rounded-full"
            style={{ left: `${at(answer)}%` }}
          />
          {mine !== null && (
            <span
              className="border-accent absolute top-1/2 size-6 -translate-1/2 rounded-full border-4 bg-white"
              style={{ left: `${at(mine)}%` }}
            />
          )}
        </div>
        <div className="text-muted -mx-3 flex justify-between text-sm font-bold">
          <span>{formatOnLine(min, unit)}</span>
          <span>{formatOnLine(max, unit)}</span>
        </div>
      </div>
      <figcaption className="flex flex-wrap gap-x-5 gap-y-1 font-bold">
        <span className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="border-accent size-4 rounded-full border-[3px] bg-white"
          />
          {mine === null ? "You didn't answer" : `You: ${formatOnLine(mine, unit)}`}
        </span>
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="bg-success h-4 w-1.5 rounded-full" />
          Answer: {formatOnLine(answer, unit)}
        </span>
      </figcaption>
    </figure>
  );
}

"use client";

import { MathInline } from "@/components/math/MathText";
import { mathToSpeech } from "@/lib/math/speech";

// Four tile looks. Each pairs a colour with a shape and a letter, so colour is
// never the only way to tell answers apart. Text contrast passes WCAG AA.
const TILES = [
  {
    letter: "A",
    bg: "#d12e4e",
    edge: "#9e1f39",
    fg: "#ffffff",
    shape: "M12 2.5l2.9 6.1 6.6.8-4.9 4.5 1.3 6.6L12 17.2l-5.9 3.3 1.3-6.6-4.9-4.5 6.6-.8z",
  },
  {
    letter: "B",
    bg: "#1f5bd8",
    edge: "#153f9c",
    fg: "#ffffff",
    shape: "M12 2l8.7 5v10L12 22l-8.7-5V7z",
  },
  {
    letter: "C",
    bg: "#f5a700",
    edge: "#b47a00",
    fg: "#1a1240",
    shape: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z",
  },
  { letter: "D", bg: "#0b7d69", edge: "#075446", fg: "#ffffff", shape: "M12 3l10 18H2z" },
] as const;

/** Multiple-choice answers as big coloured tiles. Each is a real radio button. */
export function AnswerTiles({
  options,
  value,
  onChange,
  disabled,
}: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  // Short answers sit two by two like a game show; longer ones get a full row each
  const twoUp = options.every((o) => o.length <= 28);
  return (
    <fieldset disabled={disabled} className={`grid gap-3 ${twoUp ? "grid-cols-2" : "grid-cols-1"}`}>
      <legend className="sr-only">Choose an answer</legend>
      {options.map((opt, i) => {
        const t = TILES[i % TILES.length];
        const chosen = value === String(i);
        return (
          <label
            key={i}
            style={{ backgroundColor: t.bg, color: t.fg, ["--edge-color" as string]: t.edge }}
            className={`edge has-[:focus-visible]:outline-focus relative flex cursor-pointer gap-3 rounded-2xl p-3.5 font-extrabold transition-[transform,box-shadow] has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 ${
              twoUp ? "min-h-28 flex-col justify-between" : "min-h-16 items-center"
            } ${chosen ? "ring-focus ring-4 ring-offset-2" : ""} ${disabled ? "cursor-default" : "active:edge-pressed"}`}
          >
            <input
              type="radio"
              name="mcq"
              value={i}
              checked={chosen}
              onChange={() => onChange(String(i))}
              aria-label={mathToSpeech(opt)}
              // Invisible but covering the whole tile, so every tap or click lands
              // on the radio itself (not on the shape or text drawn under it)
              className={`absolute inset-0 z-10 m-0 size-full appearance-none rounded-2xl opacity-0 ${disabled ? "cursor-default" : "cursor-pointer"}`}
            />
            <span aria-hidden="true" className="flex shrink-0 items-center gap-1.5">
              <svg viewBox="0 0 24 24" className="size-6" fill="currentColor">
                <path d={t.shape} />
              </svg>
              <span className="font-display text-sm font-black opacity-90">{t.letter}</span>
            </span>
            <span className="text-lg leading-snug">
              <MathInline text={opt} />
            </span>
            {chosen && (
              <span
                aria-hidden="true"
                className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-white text-sm text-[#1a1240]"
              >
                ✓
              </span>
            )}
          </label>
        );
      })}
    </fieldset>
  );
}

"use client";

import { formatOnLine } from "@/lib/engine/answers/estimate";
import type { NumberLine } from "@/lib/engine/types";

interface Props {
  line: NumberLine;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}

/** Marks a value on a number line. A native range input, so keys and screen readers just work. */
export function NumberLineInput({ line, value, onChange, disabled }: Props) {
  const { min, max, step, unit } = line;
  const middle = String(min + Math.round((max - min) / 2 / step) * step);
  const shown = value || middle;
  // Unanswered until the slider is touched, so nobody hands in the middle by accident
  const touch = (e: React.SyntheticEvent<HTMLInputElement>) => {
    if (!value) onChange(e.currentTarget.value);
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end justify-between gap-3">
        <label htmlFor="answer" className="font-display font-extrabold">
          Your answer
        </label>
        <output
          htmlFor="answer"
          className={`font-display text-3xl font-black tabular-nums ${value ? "text-accent" : "text-muted"}`}
        >
          {value ? formatOnLine(Number(value), unit) : "?"}
        </output>
      </div>
      <input
        id="answer"
        name="answer"
        type="range"
        min={min}
        max={max}
        step={step}
        value={shown}
        onChange={(e) => onChange(e.target.value)}
        onPointerUp={touch}
        disabled={disabled}
        aria-valuetext={value ? formatOnLine(Number(value), unit) : "Not marked yet"}
        aria-describedby={disabled ? undefined : "answer-hint"}
        className="number-line"
      />
      <div aria-hidden="true" className="text-muted flex justify-between text-sm font-bold">
        <span>{formatOnLine(min, unit)}</span>
        <span>{formatOnLine(max, unit)}</span>
      </div>
      {!disabled && (
        <p id="answer-hint" className="text-muted text-sm font-semibold">
          Slide to your best estimate. The closer you are, the more points you get.
        </p>
      )}
    </div>
  );
}

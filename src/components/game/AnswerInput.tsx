"use client";

import { useEffect, useRef } from "react";
import { AnswerTiles } from "@/components/game/AnswerTiles";
import { NumberLineInput } from "@/components/game/NumberLineInput";
import { OrderInput } from "@/components/game/OrderInput";
import { MathInput } from "@/components/math/MathInput";
import type { InputType, NumberLine } from "@/lib/engine/types";

const HINTS: Record<Exclude<InputType, "mcq">, string> = {
  numeric: "Type a number, e.g. 42 or 3.5",
  fraction: "Type a fraction, e.g. 3/4 or 1 1/2",
  expression: "e.g. 2x + 4, x = 3, 2:5 or 4.5 x 10^3",
  multi: "Type your answer",
  text: "A word or a short sentence is enough",
  order: "Put the cards in order",
  estimate: "Type a number",
};

interface Props {
  inputType: InputType;
  options?: string[];
  line?: NumberLine;
  value: string;
  onChange: (value: string) => void;
  /** Submit from the keyboard (Enter in the maths field), with the field's current value. */
  onEnter: (value: string) => void;
  disabled: boolean;
}

export function AnswerInput({
  inputType,
  options,
  line,
  value,
  onChange,
  onEnter,
  disabled,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!disabled) inputRef.current?.focus();
  }, [disabled]);

  if (inputType === "mcq" && options) {
    return <AnswerTiles options={options} value={value} onChange={onChange} disabled={disabled} />;
  }

  if (inputType === "order" && options) {
    return <OrderInput options={options} value={value} onChange={onChange} disabled={disabled} />;
  }

  if (inputType === "estimate" && line) {
    return <NumberLineInput line={line} value={value} onChange={onChange} disabled={disabled} />;
  }

  const hint = HINTS[inputType === "mcq" ? "numeric" : inputType];
  if (inputType === "expression" || inputType === "fraction") {
    return (
      <div className="flex flex-col gap-1">
        <label id="answer-label" htmlFor="answer" className="font-display font-extrabold">
          Your answer
        </label>
        <MathInput
          id="answer"
          value={value}
          onChange={onChange}
          onEnter={onEnter}
          disabled={disabled}
          describedBy="answer-hint"
          labelledBy="answer-label"
        />
        <p id="answer-hint" className="text-muted text-sm font-semibold">
          {hint}
        </p>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor="answer" className="font-display font-extrabold">
        Your answer
      </label>
      <input
        ref={inputRef}
        id="answer"
        name="answer"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        maxLength={200}
        autoComplete="off"
        autoCapitalize={inputType === "text" ? "sentences" : "off"}
        spellCheck={inputType === "text"}
        aria-describedby="answer-hint"
        className="border-border bg-background font-display focus:border-accent min-h-14 rounded-2xl border-2 px-4 text-2xl font-extrabold"
      />
      <p id="answer-hint" className="text-muted text-sm font-semibold">
        {hint}
      </p>
    </div>
  );
}

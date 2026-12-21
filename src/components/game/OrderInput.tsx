"use client";

import { useEffect, useRef, useState } from "react";
import { MathInline } from "@/components/math/MathText";
import { mathToSpeech } from "@/lib/math/speech";

// Number badge colours for the cards, from the answer-tile palette (AA contrast)
const BADGES = [
  { bg: "#d12e4e", fg: "#ffffff" },
  { bg: "#1f5bd8", fg: "#ffffff" },
  { bg: "#f5a700", fg: "#1a1240" },
  { bg: "#0b7d69", fg: "#ffffff" },
] as const;

/** The player's order from the answer value, or the cards as dealt. */
function readOrder(value: string, count: number): number[] {
  try {
    const parsed: unknown = JSON.parse(value);
    if (
      Array.isArray(parsed) &&
      parsed.length === count &&
      new Set(parsed).size === count &&
      parsed.every((p) => Number.isInteger(p) && p >= 0 && p < count)
    )
      return parsed as number[];
  } catch {
    // Not set yet
  }
  return Array.from({ length: count }, (_, i) => i);
}

function moved(order: number[], from: number, to: number): number[] {
  const next = [...order];
  const [card] = next.splice(from, 1);
  next.splice(to, 0, card!);
  return next;
}

/**
 * Put the cards in order (Phase 2a). Drag a card by its grip, or use the
 * move buttons. The value is the order as card positions, e.g. "[2,0,1]".
 */
export function OrderInput({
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
  const order = readOrder(value, options.length);
  const [dragging, setDragging] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const items = useRef<(HTMLLIElement | null)[]>([]);

  // The cards as dealt are an answer too, so "Check answer" works straight away
  useEffect(() => {
    if (!value) onChange(JSON.stringify(order));
  }, [value, order, onChange]);

  function move(from: number, to: number, announce = true) {
    if (to < 0 || to >= order.length || to === from) return;
    onChange(JSON.stringify(moved(order, from, to)));
    if (announce)
      setAnnouncement(
        `${mathToSpeech(options[order[from]!]!)} moved to position ${to + 1} of ${order.length}`,
      );
  }

  function onPointerMove(e: React.PointerEvent) {
    if (dragging === null) return;
    // The card's new place: after every other card whose middle is above the pointer
    let to = 0;
    items.current.forEach((el, i) => {
      if (!el || i === dragging) return;
      const r = el.getBoundingClientRect();
      if (e.clientY > r.top + r.height / 2) to++;
    });
    if (to !== dragging) {
      move(dragging, to, false);
      setDragging(to);
    }
  }

  function endDrag() {
    if (dragging === null) return;
    setAnnouncement(
      `${mathToSpeech(options[order[dragging]!]!)} moved to position ${dragging + 1} of ${order.length}`,
    );
    setDragging(null);
  }

  return (
    <div className="flex flex-col gap-2">
      <p id="order-hint" className="font-display font-extrabold">
        Put the cards in order
        <span className="text-muted block text-sm font-semibold">
          Drag a card by its grip, or use the arrows
        </span>
      </p>
      <ol aria-describedby="order-hint" aria-label="Your order" className="flex flex-col gap-2">
        {order.map((card, pos) => {
          const badge = BADGES[pos % BADGES.length]!;
          const speech = mathToSpeech(options[card]!);
          const lifted = dragging === pos;
          return (
            <li
              key={card}
              ref={(el) => {
                items.current[pos] = el;
              }}
              className={`border-border bg-surface flex min-h-14 items-center gap-2 rounded-2xl border-2 py-1.5 pr-1.5 pl-1 transition-[transform,box-shadow] ${
                lifted ? "ring-focus relative z-10 scale-[1.02] shadow-lg ring-4" : "edge"
              }`}
            >
              <span
                aria-hidden="true"
                onPointerDown={(e) => {
                  if (disabled) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDragging(pos);
                }}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                className={`text-muted flex min-h-11 min-w-9 shrink-0 touch-none items-center justify-center text-xl select-none ${
                  disabled ? "" : lifted ? "cursor-grabbing" : "cursor-grab"
                }`}
              >
                ⠿
              </span>
              <span
                aria-hidden="true"
                style={{ backgroundColor: badge.bg, color: badge.fg }}
                className="font-display flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-black"
              >
                {pos + 1}
              </span>
              <span className="min-w-0 flex-1 text-lg leading-snug font-extrabold break-words">
                <span className="sr-only">{`${pos + 1}. `}</span>
                <MathInline text={options[card]!} />
              </span>
              {!disabled && (
                <span className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => move(pos, pos - 1)}
                    disabled={pos === 0}
                    aria-label={`Move up: ${speech}`}
                    className="bg-background focus-visible:outline-focus min-h-11 min-w-11 rounded-xl text-lg font-black focus-visible:outline-3 disabled:opacity-30"
                  >
                    <span aria-hidden="true">▲</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => move(pos, pos + 1)}
                    disabled={pos === order.length - 1}
                    aria-label={`Move down: ${speech}`}
                    className="bg-background focus-visible:outline-focus min-h-11 min-w-11 rounded-xl text-lg font-black focus-visible:outline-3 disabled:opacity-30"
                  >
                    <span aria-hidden="true">▼</span>
                  </button>
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { secondsLeft } from "@/lib/game/clock";

/**
 * Counts down from `seconds`. Display only: the server keeps time. Give it a
 * `key` per question so it restarts. In live rooms pass the server deadline
 * (`endsAt`) and the measured clock offset so every phone shows the same time.
 */
export function Timer({
  seconds,
  endsAt,
  offsetMs = 0,
}: {
  seconds: number;
  endsAt?: number;
  offsetMs?: number;
}) {
  const [now, setNow] = useState(() => Date.now());
  const [start] = useState(now);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  const left =
    endsAt !== undefined
      ? Math.min(seconds, secondsLeft(endsAt, now, offsetMs))
      : Math.max(0, Math.ceil(seconds - (now - start) / 1000));
  // The last five seconds turn red (the number shows it too, not just colour)
  const hurry = left <= 5;
  return (
    <div
      role="timer"
      aria-label={`${left} seconds left`}
      className="flex w-full items-center gap-3"
    >
      <div
        className="bg-foreground/15 h-2.5 flex-1 overflow-hidden rounded-full"
        aria-hidden="true"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${hurry ? "bg-danger" : "bg-go"}`}
          style={{ width: `${(left / seconds) * 100}%` }}
        />
      </div>
      <span
        aria-hidden="true"
        className={`font-display flex size-12 shrink-0 items-center justify-center rounded-full border-4 text-lg font-black tabular-nums ${hurry ? "border-danger" : "border-go"}`}
      >
        {left}
      </span>
    </div>
  );
}

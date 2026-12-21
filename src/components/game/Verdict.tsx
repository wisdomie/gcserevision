import type { ReactNode, RefObject } from "react";

export type VerdictKind = "correct" | "partial" | "wrong" | "none";

// Fixed colours (not theme tokens) so the banner looks the same in both schemes.
// Each has an icon as well as a colour; text contrast passes WCAG AA.
const LOOK: Record<VerdictKind, { bg: string; edge: string; fg: string; icon: string }> = {
  correct: { bg: "#1a7f4b", edge: "#11592f", fg: "#ffffff", icon: "✓" },
  partial: { bg: "#f5a700", edge: "#b47a00", fg: "#1a1240", icon: "½" },
  wrong: { bg: "#c92a4b", edge: "#8f1c34", fg: "#ffffff", icon: "✗" },
  none: { bg: "#3d3185", edge: "#241b5c", fg: "#ffffff", icon: "⏱" },
};

/** The slanted "Correct!" / "Not quite" banner. Its heading takes focus. */
export function VerdictBanner({
  kind,
  headingRef,
  children,
}: {
  kind: VerdictKind;
  headingRef?: RefObject<HTMLHeadingElement | null>;
  children: ReactNode;
}) {
  const l = LOOK[kind];
  return (
    <div className="px-1 py-2">
      <h2
        ref={headingRef}
        tabIndex={-1}
        style={{ backgroundColor: l.bg, color: l.fg, ["--edge-color" as string]: l.edge }}
        className="edge motion-safe:animate-slam flex -rotate-3 items-center justify-center gap-3 rounded-2xl px-4 py-3 text-center text-2xl font-black italic focus:outline-none sm:text-3xl"
      >
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-xl not-italic"
          style={{ color: l.bg === "#f5a700" ? "#1a1240" : l.bg }}
        >
          {l.icon}
        </span>
        <span>{children}</span>
      </h2>
    </div>
  );
}

/** Big "+850" points with optional chips underneath (streak, speed…). */
export function PointsBurst({ points, chips }: { points: number; chips?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      {points > 0 && (
        <p className="font-display text-accent text-5xl font-black italic tabular-nums sm:text-6xl">
          +{points.toLocaleString("en-GB")}
          <span className="sr-only"> points</span>
        </p>
      )}
      {chips && <div className="flex flex-wrap justify-center gap-2">{chips}</div>}
    </div>
  );
}

export function Chip({ children, hot = false }: { children: ReactNode; hot?: boolean }) {
  return (
    <span
      className={`rounded-full px-3 py-1.5 text-sm font-extrabold ${hot ? "bg-[#c2410c] text-white" : "bg-foreground/10"}`}
    >
      {children}
    </span>
  );
}

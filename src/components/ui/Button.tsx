import Link from "next/link";
import type { ComponentProps } from "react";

// Chunky game buttons with a "pressable" edge (see the `edge` utility in globals.css)
const base =
  "font-display inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-lg font-extrabold " +
  "transition-[transform,box-shadow,filter] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus " +
  "disabled:cursor-not-allowed";

const variants = {
  primary:
    "edge active:edge-pressed bg-go text-go-foreground [--edge-color:var(--go-edge)] hover:brightness-105 " +
    // Disabled: a calm neutral block rather than a faded yellow
    "disabled:bg-foreground/15 disabled:text-muted disabled:[--edge-color:transparent]",
  secondary:
    "edge active:edge-pressed border-2 border-border bg-surface text-foreground hover:bg-border/40 disabled:opacity-50",
  // For use on a yellow (go) background
  ink: "edge active:edge-pressed bg-go-foreground text-white [--edge-color:#000] disabled:opacity-50",
  ghost: "text-foreground hover:bg-border/40 disabled:opacity-50",
} as const;

type Variant = keyof typeof variants;

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={`${base} ${variants[variant]} ${className}`} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={`${base} ${variants[variant]} ${className}`} {...props} />;
}

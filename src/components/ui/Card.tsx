import type { ComponentProps } from "react";

const variants = {
  default: "border-border bg-surface rounded-3xl border p-4 sm:p-6",
  // The white question card: `.paper` switches the colour tokens to ink inside it
  paper: "paper edge rounded-3xl p-5 sm:p-6 [--edge-color:var(--paper-edge)]",
} as const;

export function Card({
  className = "",
  variant = "default",
  ...props
}: ComponentProps<"section"> & { variant?: keyof typeof variants }) {
  return <section className={`${variants[variant]} ${className}`} {...props} />;
}

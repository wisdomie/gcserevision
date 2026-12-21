import type { ReactNode } from "react";

export function Alert({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="border-danger bg-danger/10 text-foreground rounded-2xl border-2 px-4 py-3 text-sm font-semibold"
    >
      {children}
    </p>
  );
}

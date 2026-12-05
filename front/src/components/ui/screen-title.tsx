import type { ReactNode } from "react";

import { cn } from "../../lib/cn";

interface ScreenTitleProps {
  children: ReactNode;
  className?: string;
}

export function ScreenTitle({ children, className }: ScreenTitleProps) {
  return (
    <h1
      className={cn("font-sans text-2xl font-semibold tracking-tight text-title", className)}
    >
      {children}
    </h1>
  );
}

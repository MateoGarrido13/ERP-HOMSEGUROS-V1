import type { InputHTMLAttributes } from "react";

import { cn } from "../../lib/cn";

interface InterruptorProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "role"> {
  label: string;
}

// Interruptor del diseño (pista de 28 x 16 px con perilla blanca). Sigue siendo
// un <input type="checkbox"> real, con `role="switch"`: mismo `name`,
// `checked`, teclado y lector de pantalla; solo cambia su aspecto.
export function Interruptor({ label, className, ...props }: InterruptorProps) {
  return (
    // `className` va en la etiqueta que envuelve todo (pista y texto), no en el input.
    <label className={cn("flex cursor-pointer items-center gap-2 text-sm text-title", className)}>
      <span className="relative inline-flex h-4 w-7 shrink-0">
        <input
          {...props}
          type="checkbox"
          role="switch"
          className="peer absolute inset-0 size-full cursor-pointer appearance-none rounded-full bg-field checked:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-disabled"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0.5 top-0.5 size-3 rounded-full bg-white transition-transform peer-checked:translate-x-3 peer-disabled:bg-disabled-fg"
        />
      </span>
      {label}
    </label>
  );
}

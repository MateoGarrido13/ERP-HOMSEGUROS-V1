import { forwardRef, type InputHTMLAttributes } from "react";

import { cn } from "../../lib/cn";

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
}

// Checkbox del diseño (caja de 16 px, radio 4). Sigue siendo un
// <input type="checkbox"> real: mismo `name`, `checked`/`defaultChecked`,
// teclado y lector de pantalla; solo cambia su aspecto.
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, className, ...props },
  ref,
) {
  return (
    // `className` va en la etiqueta que envuelve todo (caja y texto), no en el input.
    <label className={cn("flex cursor-pointer items-center gap-2 text-sm text-title", className)}>
      <span className="relative inline-flex size-4 shrink-0">
        <input
          ref={ref}
          className="peer size-4 cursor-pointer appearance-none rounded border border-field bg-white checked:border-primary checked:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:border-field disabled:bg-disabled"
          {...props}
          type="checkbox"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="pointer-events-none absolute inset-0 hidden size-4 text-white peer-checked:block"
        >
          <path d="M4 8.5 7 11.5 12 5" />
        </svg>
      </span>
      {label}
    </label>
  );
});

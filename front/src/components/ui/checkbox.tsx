"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type InputHTMLAttributes,
} from "react";

import { cn } from "../../lib/cn";

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
  // Estado "indeterminado" del diseño (guion en vez de tilde). Es solo visual:
  // el valor que se envía sigue siendo el de `checked`.
  indeterminate?: boolean;
}

const iconClass =
  "pointer-events-none absolute inset-0 size-4 text-white peer-disabled:text-disabled-fg";

// Checkbox del diseño (caja de 16 px, radio 4). Sigue siendo un
// <input type="checkbox"> real: mismo `name`, `checked`/`defaultChecked`,
// teclado y lector de pantalla; solo cambia su aspecto.
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, indeterminate = false, className, ...props },
  ref,
) {
  const inputRef = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => inputRef.current as HTMLInputElement);
  useEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = indeterminate;
  }, [indeterminate]);

  return (
    // `className` va en la etiqueta que envuelve todo (caja y texto), no en el input.
    <label className={cn("flex cursor-pointer items-center gap-2 text-sm text-title", className)}>
      <span className="relative inline-flex size-4 shrink-0">
        <input
          ref={inputRef}
          className="peer size-4 cursor-pointer appearance-none rounded border border-field bg-white checked:border-primary checked:bg-primary indeterminate:border-primary indeterminate:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:border-field disabled:bg-disabled disabled:checked:border-field disabled:checked:bg-disabled disabled:indeterminate:border-field disabled:indeterminate:bg-disabled"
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
          className={cn(iconClass, indeterminate ? "block" : "hidden peer-checked:block")}
        >
          {indeterminate ? <path d="M4 8h8" /> : <path d="M4 8.5 7 11.5 12 5" />}
        </svg>
      </span>
      {label}
    </label>
  );
});

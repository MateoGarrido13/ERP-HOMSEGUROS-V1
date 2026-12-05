import { forwardRef, type InputHTMLAttributes } from "react";

import { claseCampo } from "./field-style";

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, error, hint, className, id, ...props },
  ref,
) {
  const inputId = id ?? props.name;
  const messageId = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;

  return (
    <label className="flex w-full flex-col gap-1.5">
      <span className="text-sm font-medium text-title">{label}</span>
      <input
        ref={ref}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={messageId}
        className={claseCampo(Boolean(error), "w-full", className)}
        {...props}
      />
      {error ? (
        <span id={messageId} className="text-xs text-danger">
          {error}
        </span>
      ) : hint ? (
        <span id={messageId} className="text-xs text-hint">
          {hint}
        </span>
      ) : null}
    </label>
  );
});

import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";

import { cn } from "../../lib/cn";

export const brandButtonClass = cva(
  "inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-full px-5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-fg",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-white hover:bg-primary-deep active:bg-primary-pressed focus-visible:outline-primary",
        secondary:
          "border border-field bg-white text-title hover:bg-line-subtle active:bg-line focus-visible:outline-primary disabled:border-transparent",
        ghost:
          "border border-transparent bg-transparent text-primary-deep hover:bg-brand-subtle active:border-focus active:bg-brand-subtle focus-visible:outline-primary disabled:bg-transparent",
        danger:
          "bg-danger-strong text-white hover:bg-danger active:bg-danger focus-visible:outline-danger",
      },
    },
    defaultVariants: {
      variant: "primary",
    },
  },
);

// Enlace que en mobile se ve como texto y desde `lg` como el botón
// `secondary` (perfil: «Cambiar contraseña»). Tailwind solo detecta clases
// escritas completas, por eso van con el prefijo `lg:` a mano; el test de
// brand-button las compara con la variante `secondary` para que no se desalineen.
export const linkAsSecondaryButtonClass =
  "text-center text-sm text-link underline underline-offset-2 lg:inline-flex lg:h-12 lg:items-center lg:justify-center lg:rounded-full lg:border lg:border-field lg:px-6 lg:font-medium lg:text-title lg:no-underline lg:hover:bg-line-subtle lg:active:bg-line";

interface BrandButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof brandButtonClass> {}

export function BrandButton({ variant, className, type = "button", ...props }: BrandButtonProps) {
  return <button type={type} className={cn(brandButtonClass({ variant }), className)} {...props} />;
}

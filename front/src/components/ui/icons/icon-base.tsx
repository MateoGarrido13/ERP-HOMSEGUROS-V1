import type { SVGProps } from "react";

import { cn } from "../../../lib/cn";

export type IconProps = Omit<SVGProps<SVGSVGElement>, "children">;

interface IconBaseProps extends IconProps {
  // Tamaño por defecto de cada ícono (clase de Tailwind); quien lo usa lo
  // reemplaza con `className`.
  tamano: string;
}

// Base común de los íconos de Figma: trazo con el color del texto
// (`currentColor`), decorativos (`aria-hidden`) y sin tamaño fijo en el SVG.
export function IconBase({
  tamano,
  className,
  strokeWidth = 1.75,
  viewBox = "0 0 24 24",
  children,
  ...props
}: IconBaseProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox={viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={cn(tamano, className)}
      {...props}
    >
      {children}
    </svg>
  );
}

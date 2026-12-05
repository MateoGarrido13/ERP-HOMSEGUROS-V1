import { IconBase, type IconProps } from "./icon-base";

// Chevron hacia la derecha de las tarjetas de Pendientes (Figma 48:169).
// Para el estado abierto se rota con una clase (por ejemplo `rotate-90`).
export function ChevronIcon(props: IconProps) {
  return (
    <IconBase tamano="size-5" viewBox="0 0 20 20" {...props}>
      <path d="M7.5 5L12.5 10L7.5 15" />
    </IconBase>
  );
}

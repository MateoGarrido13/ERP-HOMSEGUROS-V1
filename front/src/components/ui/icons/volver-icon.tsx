import { IconBase, type IconProps } from "./icon-base";

// Flecha "Volver" de la barra superior (Figma 47:152).
export function VolverIcon(props: IconProps) {
  return (
    <IconBase tamano="size-5" viewBox="0 0 20 20" {...props}>
      <path d="M12.5 15L7.5 10L12.5 5" />
    </IconBase>
  );
}

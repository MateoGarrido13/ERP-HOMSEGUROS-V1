import { IconBase, type IconProps } from "./icon-base";

// Signo de alerta del banner de error (Figma 24:67, 18 px; se usa a 20 px, el
// paso de la escala más cercano).
export function AlertaIcon(props: IconProps) {
  return (
    <IconBase tamano="size-5" viewBox="0 0 18 18" strokeWidth={1.5} {...props}>
      <path d="M16.5 9C16.5 13.1421 13.1421 16.5 9 16.5C4.85786 16.5 1.5 13.1421 1.5 9C1.5 4.85786 4.85786 1.5 9 1.5C13.1421 1.5 16.5 4.85786 16.5 9Z" />
      <path d="M9 6V9M9 12H9.0075" />
    </IconBase>
  );
}

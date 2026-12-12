import { type LucideIcon, type LucideProps } from "lucide-react";
import { type ReactElement } from "react";

interface IconProps extends Omit<LucideProps, "ref"> {
  /** The Lucide icon component to render */
  icon: LucideIcon;
  /** Pixel size — applied to both width and height. Default: 20 */
  size?: number;
  /** Accessible label. If omitted the icon is hidden from screen readers (decorative). */
  label?: string;
}

/**
 * Typed wrapper around lucide-react icons.
 * - Decorative icons (no label): aria-hidden="true", focusable="false"
 * - Labelled icons: role="img", aria-label set
 */
export function Icon({ icon: LucideIconComponent, size = 20, label, ...rest }: IconProps): ReactElement {
  if (label) {
    return (
      <LucideIconComponent
        width={size}
        height={size}
        role="img"
        aria-label={label}
        {...rest}
      />
    );
  }
  return (
    <LucideIconComponent
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      {...rest}
    />
  );
}

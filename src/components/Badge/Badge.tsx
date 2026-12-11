import type { ReactNode } from "react";
import type { EventCategory } from "@/lib/calendar-types";
import styles from "./Badge.module.css";

export type BadgeVariant =
  | "neutral"
  | "brand"
  | "brandSolid"
  | "inverse"
  | "ok"
  | "warn"
  | "danger"
  | "category";

export type BadgeSize = "xs" | "sm";
export type BadgeRadiusLevel = "r1" | "r2" | "r3" | "xs" | "sm" | "pill";

export interface BadgeProps {
  variant?: BadgeVariant;
  category?: EventCategory;
  size?: BadgeSize;
  pulseDot?: boolean;
  radiusLevel?: BadgeRadiusLevel;
  className?: string;
  title?: string;
  children: ReactNode;
}

export function Badge({
  variant = "neutral",
  category,
  size = "xs",
  pulseDot = false,
  radiusLevel = "pill",
  className,
  title,
  children,
}: BadgeProps) {
  return (
    <span
      className={[
        styles.badge,
        styles[`variant_${variant}`],
        styles[`size_${size}`],
        styles[`radius_${radiusLevel}`],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      data-category={variant === "category" ? category : undefined}
      title={title}
    >
      {pulseDot ? <span className={styles.pulseDot} aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

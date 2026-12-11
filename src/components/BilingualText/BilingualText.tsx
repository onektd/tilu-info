import type { ReactNode } from "react";
import styles from "./BilingualText.module.css";

export type BilingualSubSize = "xs" | "sm" | "base" | "lg";

interface BilingualTextProps {
  fi: ReactNode;
  en: ReactNode;
  subSize?: BilingualSubSize;
  className?: string;
}

/**
 * Renders a Finnish primary label paired with a slightly smaller, muted English label.
 */
export function BilingualText({
  fi,
  en,
  subSize = "xs",
  className,
}: BilingualTextProps) {
  return (
    <span
      className={[styles.bilingual, styles[`sub_${subSize}`], className]
        .filter(Boolean)
        .join(" ")}
    >
      <span className={styles.fi}>{fi}</span>{" "}
      <span className={styles.sep} aria-hidden="true">
        {"/\u00A0"}
      </span>
      <span className={styles.en} lang="en">
        {en}
      </span>
    </span>
  );
}

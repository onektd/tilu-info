import type { ReactNode } from "react";
import styles from "./BilingualText.module.css";

interface BilingualTextProps {
  fi: ReactNode;
  en: ReactNode;
  className?: string;
}

/**
 * Renders a Finnish primary label paired with a slightly smaller, muted English label.
 */
export function BilingualText({ fi, en, className }: BilingualTextProps) {
  return (
    <span className={className}>
      <span>{fi}</span>{" "}
      <span className={styles.sep} aria-hidden="true">
        {"/\u00A0"}
      </span>
      <span className={styles.en} lang="en">
        {en}
      </span>
    </span>
  );
}

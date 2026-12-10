import styles from "./StudentSkeleton.module.css";

interface StudentSkeletonProps {
  variant: "calendar" | "ruokavuorot" | "staff";
}

/**
 * Concentric squircle loading skeleton for student routes while server data streams.
 */
export function StudentSkeleton({ variant }: StudentSkeletonProps) {
  if (variant === "calendar") {
    return (
      <div aria-busy="true" aria-label="Ladataan kalenteria">
        <section className={styles.panel}>
          <div className={styles.toolbarRow}>
            <div className={`${styles.block} ${styles.titleBlock}`} />
            <div className={styles.actionsRow}>
              <div className={`${styles.block} ${styles.buttonBlock}`} />
              <div className={`${styles.block} ${styles.buttonBlock}`} />
            </div>
          </div>
        </section>

        <div className={styles.grid} style={{ marginTop: "var(--s-4)" }}>
          {Array.from({ length: 5 }, (_, idx) => (
            <div key={idx} className={styles.dayCard}>
              <div className={styles.dayHeader} />
              <div className={styles.eventRow} />
              <div className={styles.eventRow} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "ruokavuorot") {
    return (
      <section
        className={styles.panel}
        aria-busy="true"
        aria-label="Ladataan ruokavuoroja"
      >
        <div className={styles.toolbarRow}>
          <div className={`${styles.block} ${styles.titleBlock}`} />
          <div className={`${styles.block} ${styles.buttonBlock}`} />
        </div>
        <div className={`${styles.block} ${styles.subtitleBlock}`} />
        <div className={styles.tableBody} />
      </section>
    );
  }

  return (
    <div aria-busy="true" aria-label="Ladataan henkilökuntaa">
      <section className={styles.panel}>
        <div className={`${styles.block} ${styles.titleBlock}`} />
        <div className={styles.staffGrid}>
          <div className={styles.staffCard} />
          <div className={styles.staffCard} />
        </div>
      </section>
    </div>
  );
}

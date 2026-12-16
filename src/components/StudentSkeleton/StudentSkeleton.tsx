import styles from "./StudentSkeleton.module.css";

interface StudentSkeletonProps {
  variant: "calendar" | "ruokavuorot" | "staff";
}

/**
 * Shared-border loading skeleton for student routes while server data streams.
 */
export function StudentSkeleton({ variant }: StudentSkeletonProps) {
  if (variant === "calendar") {
    return (
      <div className={styles.wrap} aria-busy="true" aria-label="Ladataan kalenteria">
        <div className={styles.toolbarRow}>
          <div className={`${styles.block} ${styles.titleBlock}`} />
          <div className={styles.actionsRow}>
            <div className={`${styles.block} ${styles.buttonBlock}`} />
            <div className={`${styles.block} ${styles.buttonBlock}`} />
          </div>
        </div>

        <div className={styles.gridSheet}>
          {Array.from({ length: 5 }, (_, idx) => (
            <div key={idx} className={styles.dayCol}>
              <div className={`${styles.block} ${styles.dayHeader}`} />
              <div className={`${styles.block} ${styles.eventRow}`} />
              <div className={`${styles.block} ${styles.eventRow}`} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "ruokavuorot") {
    return (
      <div
        className={styles.wrap}
        aria-busy="true"
        aria-label="Ladataan ruokavuoroja"
      >
        <div className={styles.toolbarRow}>
          <div className={`${styles.block} ${styles.titleBlock}`} />
          <div className={`${styles.block} ${styles.buttonBlock}`} />
        </div>
        <div className={`${styles.block} ${styles.subtitleBlock}`} />
        <div className={styles.tableBody} />
      </div>
    );
  }

  return (
    <div className={styles.wrap} aria-busy="true" aria-label="Ladataan henkilökuntaa">
      <div className={`${styles.block} ${styles.titleBlock}`} />
      <div className={styles.staffGrid}>
        <div className={styles.staffCell} />
        <div className={styles.staffCell} />
      </div>
    </div>
  );
}

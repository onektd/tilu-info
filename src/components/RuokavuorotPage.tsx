import type { RuokavuorotSchedule } from "@/lib/calendar-types";
import { StudentShell } from "./StudentShell";
import styles from "./RuokavuorotPage.module.css";

interface RuokavuorotPageProps {
  schedule: RuokavuorotSchedule | null;
}

export function RuokavuorotPage({ schedule }: RuokavuorotPageProps) {
  return (
    <StudentShell>
      <section className={styles.section} aria-label="Ruokavuorot">
        <div className={styles.header}>
          <div className={styles.titleBlock}>
            <h2 className={styles.sectionTitle}>Ruokavuorot</h2>
            {schedule ? (
              <p className={styles.subtitle} lang="fi">
                {schedule.title}
                {schedule.filename && schedule.filename !== "Liite"
                  ? ` · ${schedule.filename}`
                  : ""}
              </p>
            ) : null}
          </div>

          {schedule ? (
            <a
              href={schedule.url}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.openLink}
            >
              Avaa uudessa välilehdessä ↗
            </a>
          ) : null}
        </div>

        {schedule ? (
          <div className={styles.viewerWrap}>
            <iframe
              src={schedule.previewUrl}
              title={schedule.filename !== "Liite" ? schedule.filename : schedule.title}
              className={styles.viewerFrame}
              loading="lazy"
            />
          </div>
        ) : (
          <div className={styles.emptyState}>
            <p className={styles.emptyText}>Ruokavuoroja ei löytynyt.</p>
          </div>
        )}
      </section>
    </StudentShell>
  );
}

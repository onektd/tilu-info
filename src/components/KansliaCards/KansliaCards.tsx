import type {
  KansliaOpenStatus,
  SecretaryContact,
} from "@/lib/kanslia-types";
import { Badge } from "@/components/Badge/Badge";
import { BilingualText } from "@/components/BilingualText/BilingualText";
import { translateRoleToEn, type StaffDensity } from "@/components/calendar-ui";
import styles from "./KansliaCards.module.css";

export interface KansliaStatusCardProps {
  status: KansliaOpenStatus;
  bilingual?: boolean;
  surface?: "student" | "kiosk";
}

export function KansliaStatusCard({
  status,
  bilingual = false,
  surface = "student",
}: KansliaStatusCardProps) {
  const detailNode =
    status.isOpen && status.currentWindowLabel ? (
      bilingual ? (
        <BilingualText
          fi={`Palvelee klo ${status.currentWindowLabel}`}
          en={`Open until ${status.currentWindowLabel.split("–")[1] ?? ""}`}
        />
      ) : (
        `Palvelee klo ${status.currentWindowLabel}`
      )
    ) : status.holidayTitle ? (
      bilingual ? (
        <BilingualText
          fi={`Loma-aika (${status.holidayTitle})`}
          en="School holiday"
        />
      ) : (
        `Loma-aika (${status.holidayTitle})`
      )
    ) : status.nextWindowLabel ? (
      bilingual ? (
        <BilingualText
          fi={`Seuraava klo ${status.nextWindowLabel}`}
          en={`Next ${status.nextWindowLabel}`}
        />
      ) : (
        `Seuraava klo ${status.nextWindowLabel}`
      )
    ) : bilingual ? (
      <BilingualText fi="Kanslia on kiinni" en="Office is closed" />
    ) : (
      "Kanslia on kiinni"
    );

  return (
    <div
      className={[
        styles.statusCard,
        status.isOpen ? styles.statusCardOpen : styles.statusCardClosed,
        surface === "kiosk" ? styles.surface_kiosk : styles.surface_student,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className={styles.statusTop}>
        <span
          className={`${styles.statusBadge} ${
            status.isOpen ? styles.statusOpen : styles.statusClosed
          }`}
        >
          <span className={styles.statusDot} aria-hidden="true" />
          {status.isOpen ? (
            bilingual ? (
              <BilingualText fi="Avoinna nyt" en="Open now" />
            ) : (
              "Avoinna nyt"
            )
          ) : bilingual ? (
            <BilingualText fi="Suljettu" en="Closed" />
          ) : (
            "Suljettu"
          )}
        </span>
        <span className={`${styles.statusDetail} tabular-nums`}>
          {detailNode}
        </span>
      </div>
    </div>
  );
}

export interface KansliaScheduleCardProps {
  labelFi: string;
  labelEn?: string;
  daysLabelFi?: string;
  daysLabelEn?: string;
  hoursText: string;
  isActive?: boolean;
  bilingual?: boolean;
  surface?: "student" | "kiosk";
}

export function KansliaScheduleCard({
  labelFi,
  labelEn,
  daysLabelFi,
  daysLabelEn,
  hoursText,
  isActive = false,
  bilingual = false,
  surface = "student",
}: KansliaScheduleCardProps) {
  return (
    <div
      className={[
        styles.scheduleBox,
        isActive ? styles.scheduleBoxActive : "",
        surface === "kiosk" ? styles.surface_kiosk : styles.surface_student,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className={styles.scheduleTitleRow}>
        <span className={styles.scheduleLabel}>
          {bilingual && labelEn ? (
            <BilingualText fi={labelFi} en={labelEn} />
          ) : (
            labelFi
          )}
        </span>
        {isActive && surface !== "kiosk" ? (
          <Badge variant="brand" size="xs" radiusLevel="xs">
            {bilingual ? (
              <BilingualText fi="Voimassa" en="Active" />
            ) : (
              "Voimassa"
            )}
          </Badge>
        ) : null}
      </div>

      <div className={`${styles.scheduleTime} tabular-nums`}>
        {daysLabelFi ? (
          <span className={styles.scheduleDays}>
            {bilingual && daysLabelEn ? (
              <BilingualText fi={daysLabelFi} en={daysLabelEn} />
            ) : (
              daysLabelFi
            )}
          </span>
        ) : null}
        <span className={styles.scheduleHours}>{hoursText}</span>
      </div>
    </div>
  );
}

export interface StaffContactCardProps {
  person: SecretaryContact;
  bilingual?: boolean;
  density?: StaffDensity;
  surface?: "student" | "kiosk";
  showCopyEmail?: boolean;
  showWilmaLink?: boolean;
  copiedEmail?: string | null;
  onCopyEmail?: (email: string) => void;
}

export function StaffContactCard({
  person,
  bilingual = false,
  density = "pair",
  surface = "student",
  showCopyEmail = false,
  showWilmaLink = false,
  copiedEmail = null,
  onCopyEmail,
}: StaffContactCardProps) {
  const isCopied = person.email !== null && copiedEmail === person.email;

  return (
    <article
      className={[
        styles.staffCard,
        surface === "kiosk" ? styles.surface_kiosk : styles.surface_student,
      ]
        .filter(Boolean)
        .join(" ")}
      data-density={density}
    >
      <div className={styles.staffHeaderBlock}>
        {surface === "kiosk" ? (
          <Badge
            variant="brand"
            size="sm"
            radiusLevel="xs"
            className={styles.rolePill}
          >
            {bilingual ? (
              <BilingualText
                fi={person.role}
                en={translateRoleToEn(person.role)}
              />
            ) : (
              person.role
            )}
          </Badge>
        ) : (
          <span className={styles.roleLabel} lang="fi">
            {person.role}
          </span>
        )}
        <h3 className={styles.staffName} lang="fi">
          {person.name}
        </h3>
      </div>

      <div className={styles.contactRows}>
        {person.phone ? (
          <a
            href={`tel:${person.phone.replace(/\s+/g, "")}`}
            className={`${styles.contactRow} ${styles.contactRowLink} tabular-nums`}
          >
            {bilingual ? (
              <span className={styles.contactLabel}>
                <BilingualText fi="Puh" en="Tel" />
              </span>
            ) : (
              <span className={styles.contactLabel}>Puh</span>
            )}
            <span className={styles.contactValue}>{person.phone}</span>
          </a>
        ) : null}

        {person.email ? (
          <div className={styles.contactRow}>
            <a
              href={`mailto:${person.email}`}
              className={styles.emailLinkWrap}
            >
              <span className={styles.contactLabel}>
                {bilingual ? (
                  <BilingualText fi="S-posti" en="Email" />
                ) : (
                  "S-posti"
                )}
              </span>
              <span className={styles.emailValue}>{person.email}</span>
            </a>

            {showCopyEmail ? (
              <button
                type="button"
                onClick={() => onCopyEmail?.(person.email!)}
                className={`${styles.copyBtn} ${
                  isCopied ? styles.copyBtnDone : ""
                }`}
              >
                {isCopied ? "Kopioitu!" : "Kopioi"}
              </button>
            ) : null}
          </div>
        ) : null}

        {showWilmaLink ? (
          <a
            href="https://vantaa.inschool.fi"
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.contactRow} ${styles.contactRowLink}`}
          >
            <span className={styles.contactLabel}>Wilma</span>
            <span className={styles.contactValue}>
              {bilingual ? (
                <BilingualText fi="Wilma-viestillä" en="Via Wilma" />
              ) : (
                "Wilma-viestillä"
              )}
            </span>
          </a>
        ) : null}
      </div>
    </article>
  );
}

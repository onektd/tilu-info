"use client";

import { useEffect, useMemo, useState } from "react";
import type { RuokavuorotSchedule } from "@/lib/calendar-types";
import { getHelsinkiParts } from "@/lib/date-utils";
import { extractGoogleDriveFileId } from "@/lib/google-drive";
import type { WeekdayKey } from "@/lib/ruokavuorot-parser";
import {
  readRuokavuorotClientCache,
  writeRuokavuorotClientCache,
} from "@/lib/ruokavuorot-client-cache";
import {
  detectAttachmentTypeHint,
  toDirectDownloadUrl,
  type RuokavuorotResolvedData,
} from "@/lib/ruokavuorot-service";
import { StudentShell } from "@/components/StudentShell/StudentShell";
import styles from "./RuokavuorotPage.module.css";

interface RuokavuorotPageProps {
  schedule: RuokavuorotSchedule | null;
}

const CLIENT_FETCH_TIMEOUT_MS = 15_000;

const SHORT_WEEKDAY_LABELS: Record<WeekdayKey, string> = {
  maanantai: "Ma",
  tiistai: "Ti",
  keskiviikko: "Ke",
  torstai: "To",
  perjantai: "Pe",
};

function getDefaultHelsinkiWeekday(): WeekdayKey {
  const { year, month, day } = getHelsinkiParts(new Date());
  const utcDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  switch (utcDay) {
    case 1:
      return "maanantai";
    case 2:
      return "tiistai";
    case 3:
      return "keskiviikko";
    case 4:
      return "torstai";
    case 5:
      return "perjantai";
    default:
      return "maanantai";
  }
}

function normalizeSearchToken(value: string): string {
  return value.replace(/\s+/g, "").toLowerCase();
}

export function RuokavuorotPage({ schedule }: RuokavuorotPageProps) {
  const [query, setQuery] = useState("");
  const [imageError, setImageError] = useState(false);
  const [selectedDay, setSelectedDay] = useState<WeekdayKey>("maanantai");
  const isImageSchedule = Boolean(
    schedule && detectAttachmentTypeHint(schedule) === "image"
  );
  const needsPdfResolution = Boolean(schedule && !isImageSchedule);

  const [pdfResolution, setPdfResolution] = useState<{
    key: string;
    data: RuokavuorotResolvedData;
  } | null>(null);

  const scheduleKey = schedule ? `${schedule.url}::${schedule.filename}` : "";

  useEffect(() => {
    if (!schedule || !needsPdfResolution) return;

    let cancelled = false;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      CLIENT_FETCH_TIMEOUT_MS
    );

    const driveId = extractGoogleDriveFileId(schedule.url);
    const cacheBuster = encodeURIComponent(driveId ?? schedule.url);

    (async () => {
      try {
        // 1. Instant localStorage hit
        const cached = readRuokavuorotClientCache(schedule);
        if (cached?.kind === "pdf" && cached.parsedTable) {
          if (!cancelled) {
            setPdfResolution({ key: scheduleKey, data: cached });
          }
          return;
        }

        // 2. Cold browser fetch + client-side PDF parse
        const res = await fetch(`/api/ruokavuorot-pdf?v=${cacheBuster}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const buffer = await res.arrayBuffer();
        if (cancelled) return;

        const { parseRuokavuorotPdfBuffer } = await import(
          "@/lib/ruokavuorot-parser"
        );
        const parsedTable = await parseRuokavuorotPdfBuffer(buffer);
        if (cancelled) return;

        if (!parsedTable) {
          console.warn(
            "[ruokavuorot] client parse fallback: parser returned null"
          );
          setPdfResolution({
            key: scheduleKey,
            data: { kind: "fallback", parsedTable: null, imageUrl: null },
          });
          return;
        }

        const pdfResult: RuokavuorotResolvedData = {
          kind: "pdf",
          parsedTable,
          imageUrl: null,
        };
        writeRuokavuorotClientCache(schedule, pdfResult);
        setPdfResolution({ key: scheduleKey, data: pdfResult });
      } catch (err) {
        if (cancelled) return;
        const reason = err instanceof Error ? err.message : String(err);
        console.warn("[ruokavuorot] client parse fallback:", reason);
        setPdfResolution({
          key: scheduleKey,
          data: { kind: "fallback", parsedTable: null, imageUrl: null },
        });
      } finally {
        window.clearTimeout(timeoutId);
      }
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [schedule, scheduleKey, needsPdfResolution]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setSelectedDay(getDefaultHelsinkiWeekday());
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const isLoading =
    needsPdfResolution &&
    (!pdfResolution || pdfResolution.key !== scheduleKey);

  const effectiveResolved: RuokavuorotResolvedData = !schedule
    ? { kind: "fallback", parsedTable: null, imageUrl: null }
    : isImageSchedule
      ? {
          kind: "image",
          parsedTable: null,
          imageUrl: toDirectDownloadUrl(schedule.url),
        }
      : pdfResolution && pdfResolution.key === scheduleKey
        ? pdfResolution.data
        : { kind: "fallback", parsedTable: null, imageUrl: null };

  const normalizedQuery = normalizeSearchToken(query);
  const hasQuery = normalizedQuery.length > 0;

  const parsedTable = effectiveResolved.parsedTable;

  // Pre-normalize course codes once per parsed table for instant search
  const normalizedRows = useMemo(() => {
    if (!parsedTable) return [];
    return parsedTable.rows.map((row) => {
      const normalizedCells: Record<
        WeekdayKey,
        Array<{ raw: string; norm: string; isHyppy: boolean }>
      > = {
        maanantai: [],
        tiistai: [],
        keskiviikko: [],
        torstai: [],
        perjantai: [],
      };

      for (const col of parsedTable.columns) {
        const list = row.cells[col.key] ?? [];
        normalizedCells[col.key] = list.map((raw) => ({
          raw,
          norm: normalizeSearchToken(raw),
          isHyppy: /^hyppytunti$/i.test(raw.trim()),
        }));
      }

      return { row, normalizedCells };
    });
  }, [parsedTable]);

  // Memoize search matches across all 5 weekdays
  const searchAnalysis = useMemo(() => {
    if (!parsedTable || !hasQuery) {
      return {
        matchingShifts: 0,
        matchingCells: 0,
        rowHasMatchMap: new Map<number, boolean>(),
        mobileMatches: [] as Array<{
          shiftNumber: number;
          shiftLabel: string;
          ruokailuTime: string | null;
          oppituntiTimes: string[];
          dayKey: WeekdayKey;
          dayLabel: string;
          palkki: string | null;
          courses: Array<{ raw: string; isMatch: boolean; isHyppy: boolean }>;
        }>,
      };
    }

    let matchingShifts = 0;
    let matchingCells = 0;
    const rowHasMatchMap = new Map<number, boolean>();
    const mobileMatches: Array<{
      shiftNumber: number;
      shiftLabel: string;
      ruokailuTime: string | null;
      oppituntiTimes: string[];
      dayKey: WeekdayKey;
      dayLabel: string;
      palkki: string | null;
      courses: Array<{ raw: string; isMatch: boolean; isHyppy: boolean }>;
    }> = [];

    for (const { row, normalizedCells } of normalizedRows) {
      let rowMatched = false;

      for (const col of parsedTable.columns) {
        const items = normalizedCells[col.key];
        let cellMatched = false;
        const mappedCourses = items.map((item) => {
          const isMatch = item.norm.includes(normalizedQuery);
          if (isMatch) cellMatched = true;
          return {
            raw: item.raw,
            isMatch,
            isHyppy: item.isHyppy,
          };
        });

        if (cellMatched) {
          matchingCells++;
          rowMatched = true;
          mobileMatches.push({
            shiftNumber: row.shiftNumber,
            shiftLabel: row.label,
            ruokailuTime: row.ruokailuTime,
            oppituntiTimes: row.oppituntiTimes,
            dayKey: col.key,
            dayLabel: col.label,
            palkki: col.palkki,
            courses: mappedCourses,
          });
        }
      }

      rowHasMatchMap.set(row.shiftNumber, rowMatched);
      if (rowMatched) matchingShifts++;
    }

    return {
      matchingShifts,
      matchingCells,
      rowHasMatchMap,
      mobileMatches,
    };
  }, [parsedTable, normalizedRows, hasQuery, normalizedQuery]);

  const subtitleText = useMemo(() => {
    if (!schedule) return null;
    const parts: string[] = [];
    if (parsedTable?.periodTitle) {
      parts.push(parsedTable.periodTitle);
    } else if (schedule.title) {
      parts.push(schedule.title);
    }
    if (schedule.filename && schedule.filename !== "Liite") {
      parts.push(schedule.filename);
    }
    return parts.join(" · ");
  }, [schedule, parsedTable]);

  const selectedColumn = useMemo(() => {
    if (!parsedTable) return null;
    return (
      parsedTable.columns.find((col) => col.key === selectedDay) ??
      parsedTable.columns[0] ??
      null
    );
  }, [parsedTable, selectedDay]);

  return (
    <StudentShell activeTab="ruokavuorot">
      <section className={styles.section} aria-label="Ruokavuorot">
        <div className={styles.header}>
          <div className={styles.titleBlock}>
            <h1 className={styles.sectionTitle}>Ruokavuorot</h1>
            {subtitleText ? (
              <p className={styles.subtitle} lang="fi">
                {subtitleText}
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
              <span>Alkuperäinen PDF</span>
              <svg
                width="13"
                height="13"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6.5 3.5H3.5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-3" />
                <path d="M9.5 2.5h4v4M13.5 2.5L7.5 8.5" />
              </svg>
            </a>
          ) : null}
        </div>

        {!schedule ? (
          <div className={styles.emptyState}>
            <p className={styles.emptyText}>Ruokavuoroja ei löytynyt.</p>
          </div>
        ) : isLoading ? (
          <div
            className={styles.loadingWrap}
            aria-busy="true"
            aria-label="Ladataan ruokavuoroja"
          >
            <div className={styles.loadingBar} />
            <div className={styles.loadingBody} />
          </div>
        ) : effectiveResolved.kind === "pdf" && parsedTable ? (
          <div className={styles.tableContainer}>
            <div className={styles.searchBar}>
              <div className={styles.searchInputWrap}>
                <svg
                  className={styles.searchIcon}
                  viewBox="0 0 20 20"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="9"
                    cy="9"
                    r="5.75"
                    stroke="currentColor"
                    strokeWidth="1.75"
                  />
                  <path
                    d="M13.5 13.5L17 17"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                  />
                </svg>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Hae kurssilla (esim. ENA06)..."
                  aria-label="Hae kurssilla"
                  className={styles.searchInput}
                />
                {hasQuery ? (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className={styles.clearButton}
                    aria-label="Tyhjennä haku"
                  >
                    ×
                  </button>
                ) : null}
              </div>
              {hasQuery ? (
                <p className={`${styles.searchStatus} tabular-nums`} aria-live="polite">
                  {searchAnalysis.matchingCells > 0
                    ? `${searchAnalysis.matchingCells} osumaa (${searchAnalysis.matchingShifts} vuorossa)`
                    : "Ei tuloksia"}
                </p>
              ) : null}
            </div>

            {/* Mobile (< 768px) layout */}
            <div className={styles.mobileView}>
              {!hasQuery ? (
                <>
                  <div
                    className={styles.dayTabs}
                    role="tablist"
                    aria-label="Valitse viikonpäivä"
                  >
                    {parsedTable.columns.map((col, colIdx) => {
                      const isActive = col.key === selectedDay;
                      return (
                        <button
                          key={col.key}
                          id={`ruokavuorot-tab-${col.key}`}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          aria-controls="ruokavuorot-day-panel"
                          tabIndex={isActive ? 0 : -1}
                          onClick={() => setSelectedDay(col.key)}
                          onKeyDown={(e) => {
                            const cols = parsedTable.columns;
                            let nextIdx: number | null = null;
                            if (e.key === "ArrowRight") {
                              nextIdx = (colIdx + 1) % cols.length;
                            } else if (e.key === "ArrowLeft") {
                              nextIdx = (colIdx - 1 + cols.length) % cols.length;
                            }
                            if (nextIdx !== null) {
                              e.preventDefault();
                              const nextKey = cols[nextIdx].key;
                              setSelectedDay(nextKey);
                              document
                                .getElementById(`ruokavuorot-tab-${nextKey}`)
                                ?.focus();
                            }
                          }}
                          className={`${styles.dayTab} ${
                            isActive ? styles.dayTabActive : ""
                          }`}
                        >
                          {SHORT_WEEKDAY_LABELS[col.key]}
                        </button>
                      );
                    })}
                  </div>

                  {selectedColumn ? (
                    <div className={styles.mobileDayBanner}>
                      <span className={styles.mobileDayTitle}>
                        {selectedColumn.label}
                      </span>
                      {selectedColumn.palkki ? (
                        <span className={styles.mobileDayPalkki}>
                          {selectedColumn.palkki}
                        </span>
                      ) : null}
                    </div>
                  ) : null}

                  <div
                    id="ruokavuorot-day-panel"
                    role="tabpanel"
                    aria-labelledby={`ruokavuorot-tab-${selectedDay}`}
                    className={styles.mobileCardList}
                  >
                    {normalizedRows.map(({ row, normalizedCells }) => {
                      const courses = normalizedCells[selectedDay] ?? [];
                      return (
                        <article
                          key={row.shiftNumber}
                          className={styles.mobileCard}
                        >
                          <div className={styles.mobileCardHeader}>
                            <div className={styles.mobileCardTitleGroup}>
                              <span className={styles.vuoroBadge}>
                                {row.label}
                              </span>
                              {row.ruokailuTime ? (
                                <span className={`${styles.ruokailuTime} tabular-nums`}>
                                  Ruokailu {row.ruokailuTime}
                                </span>
                              ) : null}
                            </div>
                          </div>

                          {courses.length > 0 ? (
                            <ul className={styles.courseList}>
                              {courses.map((course, idx) => (
                                <li
                                  key={`${course.raw}-${idx}`}
                                  className={[
                                    styles.courseChip,
                                    course.isHyppy ? styles.courseChipHyppy : "",
                                  ]
                                    .filter(Boolean)
                                    .join(" ")}
                                >
                                  {course.raw}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <span className={styles.emptyCell}>—</span>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </>
              ) : searchAnalysis.mobileMatches.length > 0 ? (
                <div className={styles.mobileCardList}>
                  {searchAnalysis.mobileMatches.map((match) => (
                    <article
                      key={`${match.dayKey}-${match.shiftNumber}`}
                      className={styles.mobileCard}
                    >
                      <div className={styles.mobileCardHeader}>
                        <div className={styles.mobileCardTitleGroup}>
                          <span className={styles.mobileMatchDayBadge}>
                            {match.dayLabel}
                            {match.palkki ? ` · ${match.palkki}` : ""}
                          </span>
                          <span className={styles.vuoroBadge}>
                            {match.shiftLabel}
                          </span>
                          {match.ruokailuTime ? (
                            <span className={`${styles.ruokailuTime} tabular-nums`}>
                              Ruokailu {match.ruokailuTime}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <ul className={styles.courseList}>
                        {match.courses.map((course, idx) => (
                          <li
                            key={`${course.raw}-${idx}`}
                            className={[
                              styles.courseChip,
                              course.isHyppy ? styles.courseChipHyppy : "",
                              course.isMatch
                                ? styles.courseChipMatch
                                : styles.courseChipDimmed,
                            ]
                              .filter(Boolean)
                              .join(" ")}
                          >
                            {course.raw}
                          </li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              ) : (
                <div className={styles.emptyState}>
                  <p className={styles.emptyText}>
                    Ei tuloksia haulla &ldquo;{query.trim()}&rdquo;.
                  </p>
                </div>
              )}
            </div>

            {/* Desktop (>= 768px) weekly table layout */}
            <div className={styles.desktopView}>
              <div className={styles.tableFrame}>
                <div className={styles.tableScroll}>
                  <table className={styles.scheduleTable}>
                    <thead>
                      <tr>
                        <th scope="col" className={styles.shiftHeader}>
                          Vuoro &amp; Ruokailu-aika
                        </th>
                        {parsedTable.columns.map((col) => (
                          <th
                            key={col.key}
                            scope="col"
                            className={styles.dayHeader}
                          >
                            <span className={styles.dayLabel}>{col.label}</span>
                            {col.palkki ? (
                              <span className={styles.palkkiLabel}>
                                {col.palkki}
                              </span>
                            ) : null}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {normalizedRows.map(({ row, normalizedCells }) => {
                        const rowHasMatch =
                          hasQuery &&
                          (searchAnalysis.rowHasMatchMap.get(row.shiftNumber) ??
                            false);

                        return (
                          <tr
                            key={row.shiftNumber}
                            className={
                              hasQuery && !rowHasMatch
                                ? styles.rowDimmed
                                : undefined
                            }
                          >
                            <th scope="row" className={styles.shiftCell}>
                              <div className={styles.shiftCellInner}>
                                <span className={styles.vuoroBadge}>
                                  {row.label}
                                </span>
                                {row.ruokailuTime ? (
                                  <span className={`${styles.ruokailuTime} tabular-nums`}>
                                    Ruokailu {row.ruokailuTime}
                                  </span>
                                ) : null}
                              </div>
                            </th>

                            {parsedTable.columns.map((col) => {
                              const courses = normalizedCells[col.key] ?? [];

                              return (
                                <td key={col.key} className={styles.courseCell}>
                                  {courses.length > 0 ? (
                                    <ul className={styles.courseList}>
                                      {courses.map((course, idx) => {
                                        const isMatch =
                                          hasQuery &&
                                          course.norm.includes(normalizedQuery);
                                        return (
                                          <li
                                            key={`${course.raw}-${idx}`}
                                            className={[
                                              styles.courseChip,
                                              course.isHyppy
                                                ? styles.courseChipHyppy
                                                : "",
                                              hasQuery && isMatch
                                                ? styles.courseChipMatch
                                                : "",
                                              hasQuery && !isMatch
                                                ? styles.courseChipDimmed
                                                : "",
                                            ]
                                              .filter(Boolean)
                                              .join(" ")}
                                          >
                                            {course.raw}
                                          </li>
                                        );
                                      })}
                                    </ul>
                                  ) : (
                                    <span className={styles.emptyCell}>—</span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        ) : effectiveResolved.kind === "image" &&
          effectiveResolved.imageUrl &&
          !imageError ? (
          <div className={styles.imageWrap}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={effectiveResolved.imageUrl}
              alt={
                schedule.filename !== "Liite"
                  ? schedule.filename
                  : schedule.title
              }
              className={styles.scheduleImage}
              onError={() => setImageError(true)}
            />
          </div>
        ) : (
          <div className={styles.viewerWrap}>
            <iframe
              src={schedule.previewUrl}
              title={
                schedule.filename !== "Liite"
                  ? schedule.filename
                  : schedule.title
              }
              className={styles.viewerFrame}
              loading="lazy"
            />
          </div>
        )}
      </section>
    </StudentShell>
  );
}

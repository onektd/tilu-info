export interface SecretaryContact {
  role: string;
  name: string;
  email: string | null;
  phone: string | null;
}

export interface TimeWindow {
  startMinute: number;
  endMinute: number;
  label: string;
}

export interface KansliaHoursSchedule {
  rawText: string;
  daysLabelFi: string;
  daysLabelEn: string;
  weekdays: number[]; // 0 = Monday .. 6 = Sunday
  windows: TimeWindow[];
}

export interface KansliaPayload {
  sourceUrl: string;
  fetchedAtIso: string;
  secretaries: SecretaryContact[];
  normalHours: KansliaHoursSchedule;
  examWeekHours: KansliaHoursSchedule;
  generalEmail: string | null;
  visitingAddress: string[];
  postalAddress: string[];
  usedFallbackCache?: boolean;
}

export interface KansliaOpenStatus {
  isOpen: boolean;
  isExamWeek: boolean;
  activeSchedule: KansliaHoursSchedule;
  currentWindowLabel: string | null;
  nextWindowLabel: string | null;
  holidayTitle: string | null;
}

export type KnownStaffRole =
  | "Lukiosihteeri"
  | "Rehtori"
  | "Apulaisrehtori"
  | "Vararehtori"
  | "IB-koordinaattori"
  | "Tekninen kouluisäntä"
  | "Vartija";

export type StaffRoleFilter = KnownStaffRole | (string & {});

export interface StaffContact {
  role: string;
  name: string;
  email: string | null;
  phone: string | null;
}

/** Alias kept for shared card components */
export type SecretaryContact = StaffContact;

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

export interface KansliaOpeningHours {
  normalHours: KansliaHoursSchedule;
  examWeekHours: KansliaHoursSchedule;
}

export interface KansliaPayload {
  sourceUrl: string;
  fetchedAtIso: string;
  staff: StaffContact[];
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

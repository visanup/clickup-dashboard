export type HolidayScope = "all" | "assignee";

export type HolidayType =
  | "Company Holiday"
  | "Sick Leave"
  | "Vacation Leave"
  | "Other Leave";

export type HolidayEntry = {
  id: number;
  date: string;
  type: HolidayType | string;
  scope: HolidayScope;
  assigneeName: string | null;
  notes: string | null;
  createdAt: string;
};

export type HolidayPayload = {
  date: string;
  type: HolidayType | string;
  scope: HolidayScope;
  assigneeName?: string | null;
  notes?: string | null;
};

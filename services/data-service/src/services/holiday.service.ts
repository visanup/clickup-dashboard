import { query } from "../db/query";

type HolidayRow = {
  id: number;
  holiday_date: Date;
  holiday_type: string;
  scope: string;
  assignee_name: string | null;
  notes: string | null;
  created_at: Date;
};

export type HolidayEntry = {
  id: number;
  date: string;
  type: string;
  scope: "all" | "assignee";
  assigneeName: string | null;
  notes: string | null;
  createdAt: string;
};

export type HolidayInput = {
  date: string;
  type: string;
  scope: "all" | "assignee";
  assigneeName?: string | null;
  notes?: string | null;
};

const formatDateKey = (value: Date) => {
  const year = value.getFullYear();
  const month = `${value.getMonth() + 1}`.padStart(2, "0");
  const day = `${value.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const mapRow = (row: HolidayRow): HolidayEntry => ({
  id: row.id,
  date: formatDateKey(row.holiday_date),
  type: row.holiday_type,
  scope: row.scope === "assignee" ? "assignee" : "all",
  assigneeName: row.assignee_name,
  notes: row.notes,
  createdAt: row.created_at.toISOString()
});

export const listHolidays = async (): Promise<HolidayEntry[]> => {
  const rows = await query<HolidayRow>(
    `SELECT id, holiday_date, holiday_type, scope, assignee_name, notes, created_at
     FROM core.holidays
     ORDER BY holiday_date DESC, id DESC`
  );
  return rows.map(mapRow);
};

export const createHoliday = async (input: HolidayInput): Promise<HolidayEntry> => {
  const rows = await query<HolidayRow>(
    `INSERT INTO core.holidays (holiday_date, holiday_type, scope, assignee_name, notes)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, holiday_date, holiday_type, scope, assignee_name, notes, created_at`,
    [input.date, input.type, input.scope, input.assigneeName ?? null, input.notes ?? null]
  );
  return mapRow(rows[0]);
};

import type { Request, Response } from "express";

import { createHoliday, listHolidays } from "../services/holiday.service";

const allowedTypes = new Set([
  "Company Holiday",
  "Sick Leave",
  "Vacation Leave",
  "Other Leave"
]);

const allowedScopes = new Set(["all", "assignee"]);

const isValidDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);

export const getHolidays = async (_req: Request, res: Response) => {
  try {
    const holidays = await listHolidays();
    res.json(holidays);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected error";
    res.status(500).json({ message });
  }
};

export const postHoliday = async (req: Request, res: Response) => {
  try {
    const { date, type, scope, assigneeName, notes } = req.body as Record<string, unknown>;

    if (typeof date !== "string" || !isValidDate(date)) {
      res.status(400).json({ message: "Invalid date" });
      return;
    }
    if (typeof type !== "string" || !allowedTypes.has(type)) {
      res.status(400).json({ message: "Invalid holiday type" });
      return;
    }
    if (typeof scope !== "string" || !allowedScopes.has(scope)) {
      res.status(400).json({ message: "Invalid scope" });
      return;
    }
    if (scope === "assignee" && (typeof assigneeName !== "string" || !assigneeName.trim())) {
      res.status(400).json({ message: "Assignee name is required" });
      return;
    }

    const created = await createHoliday({
      date: date.trim(),
      type: type.trim(),
      scope: scope === "assignee" ? "assignee" : "all",
      assigneeName:
        scope === "assignee" && typeof assigneeName === "string" ? assigneeName.trim() : null,
      notes: typeof notes === "string" ? notes.trim() : null
    });

    res.status(201).json(created);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected error";
    res.status(500).json({ message });
  }
};

import type { Request, Response } from "express";

import { getDashboardData } from "../services/dashboard.service";

const parseList = (value: unknown) => {
  if (Array.isArray(value)) {
    return value.flatMap((item) => item.split(",")).map((item) => item.trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    return value.split(",").map((item) => item.trim()).filter(Boolean);
  }
  return [];
};

const parseDateValue = (value: unknown) => {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }
  const numeric = Number(trimmed);
  if (Number.isFinite(numeric)) {
    return new Date(numeric);
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
};

export const getDashboard = async (req: Request, res: Response) => {
  try {
    const filters = {
      from: parseDateValue(req.query.from),
      to: parseDateValue(req.query.to),
      project: parseList(req.query.project),
      assignee: parseList(req.query.assignee),
      workType: parseList(req.query.work_type),
      status: parseList(req.query.status),
      business: parseList(req.query.business),
      phase: parseList(req.query.phase),
      workstream: parseList(req.query.workstream)
    };

    const payload = await getDashboardData(filters);
    res.json(payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected error";
    res.status(500).json({ message });
  }
};

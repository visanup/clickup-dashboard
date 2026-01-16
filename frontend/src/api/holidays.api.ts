import type { HolidayEntry, HolidayPayload } from "../types/holiday";
import { apiGet, apiPost } from "./client";

export const fetchHolidays = () => apiGet<HolidayEntry[]>("/api/holidays");

export const createHoliday = (payload: HolidayPayload) =>
  apiPost<HolidayEntry>("/api/holidays", payload);

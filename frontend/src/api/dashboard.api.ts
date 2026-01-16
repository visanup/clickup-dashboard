import type { DashboardResponse } from "../types/dashboard";
import { apiGet } from "./client";

export const fetchDashboard = () => apiGet<DashboardResponse>("/dashboards/executive-pulse");

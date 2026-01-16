import { Pool } from "pg";

import { env } from "../config/env";

export const pool = new Pool({
  connectionString: env.databaseUrl
});

export type TaskRow = {
  id: string;
  name: string;
  status: string;
  status_type: string | null;
  priority: string | null;
  created_date: Date | null;
  start_date: Date | null;
  due_date: Date | null;
  completed_date: Date | null;
  time_estimate: string | number | null;
  total_time_in_status: string | number | null;
  parent_id: string | null;
  list_id: string;
  list_name: string;
  folder_name: string | null;
  work_type: string | null;
  business_name: string | null;
  department_name: string | null;
  project_code: string | null;
  project_name: string | null;
  customer_name: string | null;
  phase: string | null;
  workstream: string | null;
  assignees: unknown;
};

export const query = async <T>(sql: string, params: unknown[] = []) => {
  const result = await pool.query<T>(sql, params);
  return result.rows;
};

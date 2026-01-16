import { Pool } from "pg";

import { env } from "../config/env";

export const pool = new Pool({
  connectionString: env.databaseUrl
});

type CoreTask = {
  id: string;
  name: string;
  status: string;
  statusType: string | null;
  priority: string | null;
  createdDate: Date | null;
  startDate: Date | null;
  dueDate: Date | null;
  completedDate: Date | null;
  timeEstimate: number | null;
  totalTimeInStatus: number | null;
  parentId: string | null;
  listId: string;
  listName: string;
  folderName: string | null;
  workType: string | null;
  businessName: string | null;
  departmentName: string | null;
  projectCode: string | null;
  projectName: string | null;
  customerName: string | null;
  phase: string | null;
  workstream: string | null;
  assignees: Array<{ id: string; name: string; email?: string | null; avatarUrl?: string | null }>;
};

export const upsertRawList = async (listId: string, payload: unknown) => {
  await pool.query(
    `INSERT INTO raw.clickup_lists (list_id, payload, fetched_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (list_id) DO UPDATE
     SET payload = EXCLUDED.payload,
         fetched_at = NOW()` ,
    [listId, payload]
  );
};

export const upsertRawTask = async (taskId: string, payload: unknown) => {
  await pool.query(
    `INSERT INTO raw.clickup_tasks (task_id, payload, fetched_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (task_id) DO UPDATE
     SET payload = EXCLUDED.payload,
         fetched_at = NOW()` ,
    [taskId, payload]
  );
};

export const upsertCoreTask = async (task: CoreTask) => {
  await pool.query(
    `INSERT INTO core.tasks (
      id,
      name,
      status,
      status_type,
      priority,
      created_date,
      start_date,
      due_date,
      completed_date,
      time_estimate,
      total_time_in_status,
      parent_id,
      list_id,
      list_name,
      folder_name,
      work_type,
      business_name,
      department_name,
      project_code,
      project_name,
      customer_name,
      phase,
      workstream,
      assignees,
      updated_at
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16,
      $17, $18, $19, $20, $21, $22, $23, $24, NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name,
      status = EXCLUDED.status,
      status_type = EXCLUDED.status_type,
      priority = EXCLUDED.priority,
      created_date = EXCLUDED.created_date,
      start_date = EXCLUDED.start_date,
      due_date = EXCLUDED.due_date,
      completed_date = EXCLUDED.completed_date,
      time_estimate = EXCLUDED.time_estimate,
      total_time_in_status = EXCLUDED.total_time_in_status,
      parent_id = EXCLUDED.parent_id,
      list_id = EXCLUDED.list_id,
      list_name = EXCLUDED.list_name,
      folder_name = EXCLUDED.folder_name,
      work_type = EXCLUDED.work_type,
      business_name = EXCLUDED.business_name,
      department_name = EXCLUDED.department_name,
      project_code = EXCLUDED.project_code,
      project_name = EXCLUDED.project_name,
      customer_name = EXCLUDED.customer_name,
      phase = EXCLUDED.phase,
      workstream = EXCLUDED.workstream,
      assignees = EXCLUDED.assignees,
      updated_at = NOW()` ,
    [
      task.id,
      task.name,
      task.status,
      task.statusType,
      task.priority,
      task.createdDate,
      task.startDate,
      task.dueDate,
      task.completedDate,
      task.timeEstimate,
      task.totalTimeInStatus,
      task.parentId,
      task.listId,
      task.listName,
      task.folderName,
      task.workType,
      task.businessName,
      task.departmentName,
      task.projectCode,
      task.projectName,
      task.customerName,
      task.phase,
      task.workstream,
      JSON.stringify(task.assignees)
    ]
  );
};

export const updateSyncState = async (key: string, value: unknown) => {
  await pool.query(
    `INSERT INTO core.sync_state (key, value, updated_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (key) DO UPDATE
     SET value = EXCLUDED.value,
         updated_at = NOW()` ,
    [key, value]
  );
};

export type { CoreTask };

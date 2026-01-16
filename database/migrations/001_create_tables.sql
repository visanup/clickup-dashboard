CREATE TABLE IF NOT EXISTS raw.clickup_lists (
  list_id TEXT PRIMARY KEY,
  payload JSONB NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS raw.clickup_tasks (
  task_id TEXT PRIMARY KEY,
  payload JSONB NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS core.tasks (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  status TEXT NOT NULL,
  status_type TEXT,
  priority TEXT,
  created_date TIMESTAMPTZ,
  start_date TIMESTAMPTZ,
  due_date TIMESTAMPTZ,
  completed_date TIMESTAMPTZ,
  time_estimate BIGINT,
  total_time_in_status BIGINT,
  parent_id TEXT,
  list_id TEXT NOT NULL,
  list_name TEXT NOT NULL,
  folder_name TEXT,
  work_type TEXT,
  business_name TEXT,
  department_name TEXT,
  project_code TEXT,
  project_name TEXT,
  customer_name TEXT,
  phase TEXT,
  workstream TEXT,
  assignees JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS core_tasks_status_idx ON core.tasks (status);
CREATE INDEX IF NOT EXISTS core_tasks_work_type_idx ON core.tasks (work_type);
CREATE INDEX IF NOT EXISTS core_tasks_business_idx ON core.tasks (business_name);
CREATE INDEX IF NOT EXISTS core_tasks_created_idx ON core.tasks (created_date);

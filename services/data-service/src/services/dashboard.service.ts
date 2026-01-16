import { env } from "../config/env";
import type { TaskRow } from "../db/query";
import { query } from "../db/query";

type DashboardTask = {
  id: string;
  name: string;
  assignees: { id: string; name: string; email?: string | null; avatarUrl?: string | null }[];
  createdDate: number | null;
  startDate: number | null;
  dueDate: number | null;
  completedDate: number | null;
  timeEstimate: number | null;
  totalTimeInStatus: number | null;
  priority: string | null;
  status: string;
  statusType: string | null;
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
};

type DashboardSummary = {
  totalTasks: number;
  byStatus: Record<string, number>;
  overdue: number;
};

type DashboardResponse = DashboardSummary & {
  spaceId: string;
  tasks: DashboardTask[];
};

type DashboardFilters = {
  from?: Date;
  to?: Date;
  status?: string[];
  workType?: string[];
  business?: string[];
  project?: string[];
  phase?: string[];
  workstream?: string[];
  assignee?: string[];
};

type CacheEntry = {
  expiresAt: number;
  value: DashboardResponse;
};

const cache = new Map<string, CacheEntry>();

const toNumber = (value: string | number | null) => {
  if (value === null || value === undefined) {
    return null;
  }
  const parsed = typeof value === "string" ? Number(value) : value;
  return Number.isFinite(parsed) ? parsed : null;
};

const toMs = (value: Date | null) => (value ? value.getTime() : null);

const normalizeAssignees = (raw: unknown) => {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw
    .map((item) => {
      if (!item || typeof item !== "object") {
        return null;
      }
      const typed = item as Record<string, unknown>;
      const id = String(typed.id ?? "");
      const name = String(typed.name ?? "");
      if (!id && !name) {
        return null;
      }
      return {
        id,
        name,
        email: typeof typed.email === "string" ? typed.email : null,
        avatarUrl: typeof typed.avatarUrl === "string" ? typed.avatarUrl : null
      };
    })
    .filter(
      (value): value is { id: string; name: string; email: string | null; avatarUrl: string | null } =>
        Boolean(value)
    );
};

const applyAssigneeFilter = (tasks: DashboardTask[], assignees?: string[]) => {
  if (!assignees || assignees.length === 0) {
    return tasks;
  }
  const normalized = assignees.map((value) => value.toLowerCase());
  return tasks.filter((task) =>
    task.assignees.some((assignee) => normalized.includes(assignee.name.toLowerCase()))
  );
};

const applyPhaseWorkstreamFilter = (
  tasks: DashboardTask[],
  phases?: string[],
  workstreams?: string[]
) => {
  const phaseSet = phases && phases.length > 0 ? new Set(phases) : null;
  const workstreamSet = workstreams && workstreams.length > 0 ? new Set(workstreams) : null;
  if (!phaseSet && !workstreamSet) {
    return tasks;
  }
  return tasks.filter((task) => {
    const phaseMatch = phaseSet ? (task.phase ? phaseSet.has(task.phase) : false) : false;
    const workstreamMatch = workstreamSet
      ? task.workstream
        ? workstreamSet.has(task.workstream)
        : false
      : false;

    if (phaseSet && workstreamSet) {
      return phaseMatch || workstreamMatch;
    }
    return phaseSet ? phaseMatch : workstreamMatch;
  });
};

const serializeFilters = (filters: DashboardFilters) => {
  return JSON.stringify({
    from: filters.from?.toISOString(),
    to: filters.to?.toISOString(),
    status: filters.status ?? [],
    workType: filters.workType ?? [],
    business: filters.business ?? [],
    project: filters.project ?? [],
    phase: filters.phase ?? [],
    workstream: filters.workstream ?? [],
    assignee: filters.assignee ?? []
  });
};

const buildWhere = (filters: DashboardFilters) => {
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (filters.from) {
    params.push(filters.from);
    clauses.push(`created_date >= $${params.length}`);
  }
  if (filters.to) {
    params.push(filters.to);
    clauses.push(`created_date <= $${params.length}`);
  }
  if (filters.status && filters.status.length > 0) {
    params.push(filters.status);
    clauses.push(`status = ANY($${params.length})`);
  }
  if (filters.workType && filters.workType.length > 0) {
    params.push(filters.workType);
    clauses.push(`work_type = ANY($${params.length})`);
  }
  if (filters.business && filters.business.length > 0) {
    params.push(filters.business);
    clauses.push(`business_name = ANY($${params.length})`);
  }
  if (filters.project && filters.project.length > 0) {
    params.push(filters.project);
    clauses.push(`(project_code = ANY($${params.length}) OR list_name = ANY($${params.length}))`);
  }
  const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  return { where, params };
};

const mapRow = (row: TaskRow): DashboardTask => {
  return {
    id: row.id,
    name: row.name,
    assignees: normalizeAssignees(row.assignees),
    createdDate: toMs(row.created_date),
    startDate: toMs(row.start_date),
    dueDate: toMs(row.due_date),
    completedDate: toMs(row.completed_date),
    timeEstimate: toNumber(row.time_estimate),
    totalTimeInStatus: toNumber(row.total_time_in_status),
    priority: row.priority,
    status: row.status,
    statusType: row.status_type,
    parentId: row.parent_id,
    listId: row.list_id,
    listName: row.list_name,
    folderName: row.folder_name,
    workType: row.work_type,
    businessName: row.business_name,
    departmentName: row.department_name,
    projectCode: row.project_code,
    projectName: row.project_name,
    customerName: row.customer_name,
    phase: row.phase,
    workstream: row.workstream
  };
};

const buildSummary = (tasks: DashboardTask[]): DashboardSummary => {
  const byStatus: Record<string, number> = {};
  let overdue = 0;
  const now = Date.now();

  tasks.forEach((task) => {
    byStatus[task.status] = (byStatus[task.status] ?? 0) + 1;
    const isClosed = task.status.toUpperCase() === "COMPLETE" || task.status.toUpperCase() === "CANCELLED";
    if (task.dueDate && task.dueDate < now && !isClosed) {
      overdue += 1;
    }
  });

  return {
    totalTasks: tasks.length,
    byStatus,
    overdue
  };
};

export const getDashboardData = async (filters: DashboardFilters): Promise<DashboardResponse> => {
  const cacheKey = serializeFilters(filters);
  const cached = cache.get(cacheKey);
  const now = Date.now();
  if (cached && cached.expiresAt > now) {
    return cached.value;
  }

  const { where, params } = buildWhere(filters);
  const rows = await query<TaskRow>(
    `SELECT * FROM core.tasks ${where} ORDER BY created_date DESC NULLS LAST`,
    params
  );

  let tasks = rows.map(mapRow);
  tasks = applyAssigneeFilter(tasks, filters.assignee);
  tasks = applyPhaseWorkstreamFilter(tasks, filters.phase, filters.workstream);

  const response: DashboardResponse = {
    ...buildSummary(tasks),
    spaceId: env.spaceId,
    tasks
  };

  const ttl = env.cacheTtlSeconds * 1000;
  if (ttl > 0) {
    cache.set(cacheKey, { expiresAt: now + ttl, value: response });
  }

  return response;
};

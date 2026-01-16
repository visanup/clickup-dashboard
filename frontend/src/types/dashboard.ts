export type DashboardSummary = {
  totalTasks: number;
  byStatus: Record<string, number>;
  overdue: number;
};

export type DashboardAssignee = {
  id: string;
  name: string;
  email?: string | null;
  avatarUrl?: string | null;
};

export type DashboardTask = {
  id: string;
  name: string;
  assignees: DashboardAssignee[];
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

export type DashboardResponse = DashboardSummary & {
  spaceId: string;
  tasks: DashboardTask[];
};

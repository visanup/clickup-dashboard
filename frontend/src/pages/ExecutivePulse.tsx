import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { useDashboardData } from "../hooks/useDashboardData";
import type { DashboardTask } from "../types/dashboard";
import Topbar from "../components/layout/Topbar";
import {
  formatDateInput,
  formatDays,
  formatHours,
  formatLongDate,
  formatMandays,
  formatShortDate
} from "../utils/formatters";

type StatusCategory = "Not Started" | "Active" | "Done" | "Closed";

type StatusLabel =
  | "TO DO"
  | "PLANNING"
  | "ON HOLD"
  | "IN PROGRESS"
  | "AT RISK"
  | "UPDATE REQUIRED"
  | "COMPLETE"
  | "CANCELLED";

type SegmentTone = "not-started" | "active" | "risk" | "done" | "closed";

type StatusGroup = {
  label: string;
  values: StatusLabel[];
  tone: SegmentTone;
};

type PhaseDefinition = {
  code: string;
  title: string;
};

type StackedSegment = {
  label: string;
  value: number;
  tone: SegmentTone;
};

type StackedRow = {
  name: string;
  subtitle?: string;
  segments: StackedSegment[];
};

type BottleneckItem = {
  name: string;
  count: number;
};

type WorkloadRow = {
  name: string;
  totalEstimateHours: number;
  avgEstimateHours: number;
  avgEstimateDays: number;
  avgHoursPerWorkday: number;
  taskCount: number;
  estimateCount: number;
};

type PortfolioProject = {
  id: string;
  projectName: string;
  projectCode: string;
  workType: string;
  business: string;
  completed: number;
  total: number;
  inProgress: number;
  blocked: number;
  overdue: number;
  percent: number;
  totalEstimateHours: number;
};

type ExecutionRow = {
  id: string;
  name: string;
  project: string;
  assignees: string;
  status: StatusLabel;
  daysInStatus: number;
  dueDate: number | null;
  riskFlag: string;
  link: string;
};

type MultiSetter = (value: string[] | ((prev: string[]) => string[])) => void;

type PhaseOption = {
  value: string;
  label: string;
};

type SortKey = "name" | "status" | "dueDate" | "daysInStatus";
type SortDirection = "asc" | "desc";

type DropdownProps = {
  id: string;
  label: string;
  summary: string;
  openId: string | null;
  onToggle: (id: string) => void;
  children: ReactNode;
  panelClassName?: string;
};

type NormalizedTask = DashboardTask & {
  statusLabel: StatusLabel;
  statusCategory: StatusCategory;
  isDone: boolean;
  isOverdue: boolean;
  assigneeNames: string[];
  phaseCode: string | null;
  createdDate: number | null;
  completedDate: number | null;
};

const phaseDefinitions: PhaseDefinition[] = [
  { code: "G1", title: "Intake & Clarify" },
  { code: "G2", title: "Discovery" },
  { code: "G3", title: "Solution Design" },
  { code: "G4", title: "PoC" },
  { code: "G5", title: "Prototype" },
  { code: "G6", title: "Committee" },
  { code: "GP1", title: "Design Production" },
  { code: "GP2", title: "Procurement" },
  { code: "GP3", title: "Assemble & Dev" },
  { code: "GP4", title: "FAT & Testing" },
  { code: "GP5", title: "Installation & Testing" },
  { code: "GP6", title: "UAT & User Training" },
  { code: "GP7", title: "Production Golive" }
];

const statusLabels: StatusLabel[] = [
  "TO DO",
  "PLANNING",
  "ON HOLD",
  "IN PROGRESS",
  "AT RISK",
  "UPDATE REQUIRED",
  "COMPLETE",
  "CANCELLED"
];

const executionStatusLabels: StatusLabel[] = ["TO DO", "IN PROGRESS", "AT RISK", "ON HOLD"];
const bottleneckStatusLabels: StatusLabel[] = [
  "PLANNING",
  "IN PROGRESS",
  "AT RISK",
  "UPDATE REQUIRED",
  "TO DO"
];
const riskStatusLabels: StatusLabel[] = ["AT RISK", "UPDATE REQUIRED"];
const slaTargetDays = 7;

const statusLabelToneMap: Record<StatusLabel, SegmentTone> = {
  "TO DO": "not-started",
  PLANNING: "active",
  "ON HOLD": "active",
  "IN PROGRESS": "active",
  "AT RISK": "risk",
  "UPDATE REQUIRED": "risk",
  COMPLETE: "done",
  CANCELLED: "closed"
};

const statusGroups = [
  { label: "Not Started", values: ["TO DO"] as StatusLabel[] },
  {
    label: "Active",
    values: ["PLANNING", "ON HOLD", "IN PROGRESS", "AT RISK", "UPDATE REQUIRED"] as StatusLabel[]
  },
  { label: "Done", values: ["COMPLETE"] as StatusLabel[] },
  { label: "Closed", values: ["CANCELLED"] as StatusLabel[] }
];

const worktimeStatusGroups: StatusGroup[] = [
  { label: "Not Started", values: ["TO DO"], tone: "not-started" },
  {
    label: "Active",
    values: ["PLANNING", "IN PROGRESS", "AT RISK", "UPDATE REQUIRED"],
    tone: "active"
  },
  { label: "Done", values: ["COMPLETE"], tone: "done" },
  { label: "Cancelled", values: ["CANCELLED", "ON HOLD"], tone: "closed" }
];

const defaultStatusSelection = statusGroups
  .filter((group) => group.label === "Active" || group.label === "Done")
  .flatMap((group) => group.values);

const workTypeFallback = ["AU", "AI", "AUI", "App", "Other_Service"];
const allowedAssignees = ["AmnadTaowsoam", "voravitc", "visanup", "Unassigned"];
const highlightProjectNames = ["FarmIQ", "Microplate AI System", "Oocyst", "Histopath"];
const highlightProjectKeys = highlightProjectNames.map((name) => name.toLowerCase());
const highlightProjectKeySet = new Set(highlightProjectKeys);
const portfolioPageSize = 5;

const timeScaleMin = 0;
const dayMs = 24 * 60 * 60 * 1000;
const defaultRangeStartDate = new Date(2025, 9, 1);
defaultRangeStartDate.setHours(0, 0, 0, 0);
const defaultTimePreset = "Custom";

const getDefaultRangeStartDays = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((today.getTime() - defaultRangeStartDate.getTime()) / dayMs);
  return Math.max(0, diffDays);
};

const timeScaleMax = Math.max(365, getDefaultRangeStartDays());
const timePresets = [
  { value: "Year", days: 365 },
  { value: "Month", days: 30 },
  { value: "Week", days: 7 },
  { value: "Custom", days: 30 }
];

const toDaysAgo = (dateValue: string) => {
  if (!dateValue) {
    return 0;
  }
  const selected = new Date(dateValue);
  if (Number.isNaN(selected.getTime())) {
    return 0;
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  selected.setHours(0, 0, 0, 0);
  return Math.round((today.getTime() - selected.getTime()) / dayMs);
};

const clampScaleValue = (value: number) => {
  return Math.max(timeScaleMin, Math.min(timeScaleMax, value));
};

const countWorkdays = (startMs: number, endMs: number) => {
  const start = new Date(startMs);
  const end = new Date(endMs);
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);

  if (start > end) {
    return 0;
  }

  let count = 0;
  const cursor = new Date(start);
  while (cursor <= end) {
    const day = cursor.getDay();
    if (day >= 1 && day <= 5) {
      count += 1;
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return count;
};

const getScaleRangeBounds = (startDays: number, endDays: number, now: Date) => {
  const normalizedStart = Math.max(timeScaleMin, Math.min(timeScaleMax, startDays));
  const normalizedEnd = Math.max(timeScaleMin, Math.min(timeScaleMax, endDays));
  const startOffset = Math.max(normalizedStart, normalizedEnd);
  const endOffset = Math.min(normalizedStart, normalizedEnd);

  const start = new Date(now);
  start.setDate(start.getDate() - startOffset);
  start.setHours(0, 0, 0, 0);

  const end = new Date(now);
  end.setDate(end.getDate() - endOffset);
  end.setHours(23, 59, 59, 999);

  return { start: start.getTime(), end: end.getTime() };
};

const matchesDateRange = (timestamp: number | null, bounds: { start: number; end: number }) => {
  if (!timestamp) {
    return false;
  }
  return timestamp >= bounds.start && timestamp <= bounds.end;
};

const matchesTaskDateRange = (task: NormalizedTask, bounds: { start: number; end: number }) => {
  const candidates = [task.dueDate, task.createdDate, task.startDate].filter(
    (value): value is number => typeof value === "number"
  );
  if (candidates.length === 0) {
    return true;
  }
  return candidates.some((timestamp) => matchesDateRange(timestamp, bounds));
};

const getTaskFilterDate = (task: NormalizedTask) => {
  return task.dueDate ?? task.createdDate ?? task.startDate ?? null;
};

const toEstimateHours = (value: number | null) => {
  if (!value || value <= 0) {
    return 0;
  }
  if (value >= 60_000) {
    return value / (60 * 60 * 1000);
  }
  if (value >= 1000) {
    return value / (60 * 60);
  }
  return value;
};

const normalizeStatusLabel = (status: string, statusType: string | null): StatusLabel => {
  const normalized = status.trim().toUpperCase().replace(/_/g, " ");
  if (normalized.includes("TO DO") || normalized === "TODO") {
    return "TO DO";
  }
  if (normalized.includes("PLANNING")) {
    return "PLANNING";
  }
  if (normalized.includes("ON HOLD") || normalized.includes("HOLD")) {
    return "ON HOLD";
  }
  if (normalized.includes("IN PROGRESS") || normalized.includes("PROGRESS")) {
    return "IN PROGRESS";
  }
  if (normalized.includes("AT RISK")) {
    return "AT RISK";
  }
  if (normalized.includes("UPDATE REQUIRED")) {
    return "UPDATE REQUIRED";
  }
  if (normalized.includes("COMPLETE") || normalized.includes("DONE")) {
    return "COMPLETE";
  }
  if (normalized.includes("CANCEL")) {
    return "CANCELLED";
  }
  const type = statusType?.toLowerCase() ?? "";
  if (type === "done") {
    return "COMPLETE";
  }
  if (type === "closed") {
    return "CANCELLED";
  }
  return statusLabels.includes(normalized as StatusLabel) ? (normalized as StatusLabel) : "TO DO";
};

const normalizeStatusCategory = (statusLabel: StatusLabel): StatusCategory => {
  if (statusLabel === "TO DO") {
    return "Not Started";
  }
  if (statusLabel === "COMPLETE") {
    return "Done";
  }
  if (statusLabel === "CANCELLED") {
    return "Closed";
  }
  return "Active";
};

const isClosedStatus = (task: NormalizedTask) => {
  return task.statusLabel === "COMPLETE" || task.statusLabel === "CANCELLED";
};

const extractPhaseCode = (value: string | null) => {
  if (!value) {
    return null;
  }
  const normalized = value.toUpperCase();
  const codeMatch = phaseDefinitions.find((phase) => normalized.includes(phase.code));
  if (codeMatch) {
    return codeMatch.code;
  }
  const titleMatch = phaseDefinitions.find((phase) =>
    normalized.includes(phase.title.toUpperCase())
  );
  return titleMatch?.code ?? null;
};

const toggleSelection = (value: string, setter: MultiSetter) => {
  setter((prev) => (prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]));
};

const getAssigneeNames = (task: DashboardTask) => {
  if (!task.assignees || task.assignees.length === 0) {
    return ["Unassigned"];
  }

  const normalized = task.assignees.map((assignee) =>
    normalizeAssigneeName(assignee.name || "Unassigned")
  );
  const mapped = normalized.map((name) =>
    allowedAssignees.includes(name) ? name : "Unassigned"
  );
  return mapped.length > 0 ? mapped : ["Unassigned"];
};

const normalizeOption = (value: string | null | undefined) => value?.trim() || "Unknown";

const normalizeProjectKey = (value: string) => value.trim().toLowerCase();
const isHighlightedProject = (projectName: string) =>
  highlightProjectKeySet.has(normalizeProjectKey(projectName));

const normalizeAssigneeName = (name: string) => {
  const normalized = name.trim();
  if (normalized.toLowerCase() === "amandtaowsoam") {
    return "AmnadTaowsoam";
  }
  if (normalized.toLowerCase() === "unassigned") {
    return "Unassigned";
  }
  if (normalized.toLowerCase() === "unassignee") {
    return "Unassigned";
  }
  return normalized || "Unassigned";
};

const getProjectLabel = (task: NormalizedTask) => {
  return normalizeOption(task.projectCode ?? task.listName ?? task.projectName);
};

const getPortfolioKey = (task: NormalizedTask) => {
  return task.projectName || task.listName || task.projectCode || task.listId || task.id;
};

const getDaysInStatus = (task: NormalizedTask) => {
  if (task.totalTimeInStatus && task.totalTimeInStatus > 0) {
    return task.totalTimeInStatus / dayMs;
  }
  if (task.createdDate) {
    return (Date.now() - task.createdDate) / dayMs;
  }
  return 0;
};

const summarizeSelection = (
  selected: string[],
  options: string[],
  allLabel: string,
  noneLabel = "None"
) => {
  if (selected.length === 0) {
    return noneLabel;
  }
  if (selected.length >= options.length) {
    return allLabel;
  }
  if (selected.length <= 2) {
    return selected.join(", ");
  }
  return `${selected.length} selected`;
};

const selectAllOptions = (options: string[], setter: MultiSetter) => {
  setter((prev) => (prev.length >= options.length ? [] : [...options]));
};

const FilterDropdown = ({
  id,
  label,
  summary,
  openId,
  onToggle,
  children,
  panelClassName
}: DropdownProps) => {
  const isOpen = openId === id;

  return (
    <div className={`filter-dropdown ${isOpen ? "open" : ""}`}>
      <button
        type="button"
        className="dropdown-trigger"
        onClick={() => onToggle(id)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <span className="dropdown-title">{label}</span>
        <span className="dropdown-value">{summary}</span>
        <span className="dropdown-caret">▾</span>
      </button>
      <div className={`dropdown-panel ${panelClassName ?? ""}`.trim()}>{children}</div>
    </div>
  );
};

export default function ExecutivePulse() {
  const { data, error, loading } = useDashboardData();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  const [rangeStartDays, setRangeStartDays] = useState(getDefaultRangeStartDays);
  const [rangeEndDays, setRangeEndDays] = useState(0);
  const [timePreset, setTimePreset] = useState(defaultTimePreset);
  const [globalSelectedWorkTypes, setGlobalSelectedWorkTypes] = useState<string[]>([]);
  const [globalSelectedBusinesses, setGlobalSelectedBusinesses] = useState<string[]>([]);
  const [globalSelectedProjects, setGlobalSelectedProjects] = useState<string[]>([]);
  const [globalSelectedProjectNames, setGlobalSelectedProjectNames] = useState<string[]>([]);
  const [globalSelectedAssignees, setGlobalSelectedAssignees] = useState<string[]>([]);
  const [globalSelectedStatuses, setGlobalSelectedStatuses] = useState<string[]>([]);
  const [globalSelectedPhaseWorkstreams, setGlobalSelectedPhaseWorkstreams] = useState<string[]>([]);
  const [portfolioPage, setPortfolioPage] = useState(1);
  const [tableSortKey, setTableSortKey] = useState<SortKey>("daysInStatus");
  const [tableSortDirection, setTableSortDirection] = useState<SortDirection>("desc");

  const initializedFilters = useRef(false);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) {
        return;
      }
      if (event.target.closest(".filter-dropdown")) {
        return;
      }
      setOpenDropdown(null);
    };

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenDropdown(null);
      }
    };

    document.addEventListener("click", handleClick);
    document.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("click", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  const tasks = data?.tasks ?? [];

  const normalizedTasks = useMemo<NormalizedTask[]>(() => {
    const now = Date.now();
    return tasks.map((task) => {
      const statusLabel = normalizeStatusLabel(task.status, task.statusType);
      const statusCategory = normalizeStatusCategory(statusLabel);
      const isDone = statusLabel === "COMPLETE";
      const isClosed = statusLabel === "COMPLETE" || statusLabel === "CANCELLED";
      const dueDate = task.dueDate ?? null;
      const isOverdue = Boolean(dueDate && dueDate < now && !isClosed);
      const assigneeNames = getAssigneeNames(task);
      const phaseCode = extractPhaseCode(task.phase);
      const createdDate = task.createdDate ?? task.startDate ?? task.dueDate ?? null;
      const completedDate = task.completedDate ?? null;

      return {
        ...task,
        statusLabel,
        statusCategory,
        isDone,
        isOverdue,
        assigneeNames,
        phaseCode,
        createdDate,
        completedDate
      };
    });
  }, [tasks]);

  const assigneeOptions = useMemo(() => {
    return [...allowedAssignees];
  }, []);

  const phaseOptions = useMemo<PhaseOption[]>(() => {
    return phaseDefinitions.map((phase) => ({
      value: phase.code,
      label: `${phase.code} ${phase.title}`
    }));
  }, []);

  const workstreamOptions = useMemo(() => {
    const set = new Set<string>();
    normalizedTasks.forEach((task) => {
      if (task.workstream) {
        set.add(task.workstream);
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [normalizedTasks]);

  const phaseWorkstreamOptions = useMemo(() => {
    const phaseLabels = phaseOptions.map((phase) => phase.value);
    const workstreams = workstreamOptions;
    return Array.from(new Set([...phaseLabels, ...workstreams]));
  }, [phaseOptions, workstreamOptions]);

  const phaseLabelMap = useMemo(() => {
    return phaseOptions.reduce<Record<string, string>>((acc, phase) => {
      acc[phase.value] = phase.label;
      return acc;
    }, {});
  }, [phaseOptions]);

  const phaseWorkstreamKey = useMemo(
    () => phaseWorkstreamOptions.join("|"),
    [phaseWorkstreamOptions]
  );

  const workTypeOptions = useMemo(() => {
    const extras = new Set<string>();
    normalizedTasks.forEach((task) => {
      const value = normalizeOption(task.workType);
      if (!workTypeFallback.includes(value)) {
        extras.add(value);
      }
    });
    return [
      ...workTypeFallback,
      ...Array.from(extras).sort((a, b) => a.localeCompare(b))
    ];
  }, [normalizedTasks]);

  const businessOptions = useMemo(() => {
    const set = new Set<string>();
    normalizedTasks.forEach((task) => {
      set.add(normalizeOption(task.businessName));
    });
    return set.size > 0 ? Array.from(set).sort((a, b) => a.localeCompare(b)) : [];
  }, [normalizedTasks]);

  const projectOptions = useMemo(() => {
    const set = new Set<string>();
    normalizedTasks.forEach((task) => {
      const project = normalizeOption(task.projectCode ?? task.listName ?? task.projectName);
      set.add(project);
    });
    return set.size > 0 ? Array.from(set).sort((a, b) => a.localeCompare(b)) : [];
  }, [normalizedTasks]);

  const projectNameOptions = useMemo(() => {
    const set = new Set<string>();
    normalizedTasks.forEach((task) => {
      const projectName = normalizeOption(task.projectName ?? task.listName ?? task.projectCode);
      set.add(projectName);
    });
    return set.size > 0 ? Array.from(set).sort((a, b) => a.localeCompare(b)) : [];
  }, [normalizedTasks]);

  const timeBounds = useMemo(
    () => getScaleRangeBounds(rangeStartDays, rangeEndDays, new Date()),
    [rangeStartDays, rangeEndDays]
  );

  const workdayCount = useMemo(
    () => countWorkdays(timeBounds.start, timeBounds.end),
    [timeBounds]
  );

  const isExecutionView = false;
  const showProjectFilter = isExecutionView;
  const showBusinessFilter = !isExecutionView;
  const showStructureFilter = !isExecutionView;

  const toggleDropdown = (id: string) => {
    setOpenDropdown((prev) => (prev === id ? null : id));
  };

  const timeSummary = useMemo(() => {
    const startLabel = formatShortDate(timeBounds.start);
    const endLabel = rangeEndDays === 0 ? "Today" : formatShortDate(timeBounds.end);
    return `${startLabel} - ${endLabel}`;
  }, [timeBounds, rangeEndDays]);

  const fromDateValue = useMemo(() => formatDateInput(timeBounds.start), [timeBounds.start]);
  const toDateValue = useMemo(() => formatDateInput(timeBounds.end), [timeBounds.end]);

  const handleStartRange = (value: number) => {
    const next = clampScaleValue(value);
    setRangeStartDays(Math.max(next, rangeEndDays));
    setTimePreset("Custom");
  };

  const handleEndRange = (value: number) => {
    const next = clampScaleValue(value);
    setRangeEndDays(Math.min(next, rangeStartDays));
    setTimePreset("Custom");
  };

  const handlePresetChange = (value: string) => {
    const preset = timePresets.find((item) => item.value === value);
    if (!preset) {
      return;
    }
    setTimePreset(preset.value);
    setRangeStartDays(preset.days);
    setRangeEndDays(0);
  };

  const handleResetFilters = () => {
    setRangeStartDays(getDefaultRangeStartDays());
    setRangeEndDays(0);
    setTimePreset(defaultTimePreset);
    setGlobalSelectedWorkTypes(workTypeOptions);
    setGlobalSelectedBusinesses(businessOptions);
    setGlobalSelectedProjects(projectOptions);
    setGlobalSelectedProjectNames(projectNameOptions);
    setGlobalSelectedAssignees(assigneeOptions);
    setGlobalSelectedStatuses(defaultStatusSelection);
    setGlobalSelectedPhaseWorkstreams(phaseWorkstreamOptions);
  };

  const handleTableSort = (key: SortKey) => {
    setTableSortDirection((prev) => {
      if (tableSortKey !== key) {
        return "desc";
      }
      return prev === "asc" ? "desc" : "asc";
    });
    setTableSortKey(key);
  };

  const workTypeSummary = useMemo(
    () => summarizeSelection(globalSelectedWorkTypes, workTypeOptions, "All Work Types"),
    [globalSelectedWorkTypes, workTypeOptions]
  );

  const businessSummary = useMemo(
    () => summarizeSelection(globalSelectedBusinesses, businessOptions, "All Businesses"),
    [globalSelectedBusinesses, businessOptions]
  );

  const projectSummary = useMemo(
    () => summarizeSelection(globalSelectedProjects, projectOptions, "All Projects"),
    [globalSelectedProjects, projectOptions]
  );

  const projectNameSummary = useMemo(
    () => summarizeSelection(globalSelectedProjectNames, projectNameOptions, "All Project Names"),
    [globalSelectedProjectNames, projectNameOptions]
  );

  const assigneeSummary = useMemo(
    () => summarizeSelection(globalSelectedAssignees, assigneeOptions, "All Assignees"),
    [globalSelectedAssignees, assigneeOptions]
  );

  const statusSummary = useMemo(
    () => summarizeSelection(globalSelectedStatuses, statusLabels, "All Statuses"),
    [globalSelectedStatuses]
  );

  const phaseSummary = useMemo(
    () => summarizeSelection(globalSelectedPhaseWorkstreams, phaseWorkstreamOptions, "All Structures"),
    [globalSelectedPhaseWorkstreams, phaseWorkstreamOptions]
  );

  useEffect(() => {
    if (initializedFilters.current) {
      return;
    }
    if (!data && normalizedTasks.length === 0) {
      return;
    }
    setGlobalSelectedWorkTypes(workTypeOptions);
    setGlobalSelectedBusinesses(businessOptions);
    setGlobalSelectedProjects(projectOptions);
    setGlobalSelectedProjectNames(projectNameOptions);
    setGlobalSelectedAssignees(assigneeOptions);
    setGlobalSelectedStatuses(defaultStatusSelection);
    setGlobalSelectedPhaseWorkstreams(phaseWorkstreamOptions);
    initializedFilters.current = true;
  }, [
    data,
    normalizedTasks.length,
    assigneeOptions,
    phaseWorkstreamOptions,
    workTypeOptions,
    businessOptions,
    projectOptions,
    projectNameOptions
  ]);

  const baseTasks = useMemo(() => {
    const phaseFilterActive =
      globalSelectedPhaseWorkstreams.length > 0 &&
      globalSelectedPhaseWorkstreams.length < phaseWorkstreamOptions.length;

    return normalizedTasks.filter((task) => {
      const workType = normalizeOption(task.workType);
      const business = normalizeOption(task.businessName);
      const project = normalizeOption(task.projectCode ?? task.listName ?? task.projectName);
      const projectName = normalizeOption(task.projectName ?? task.listName ?? task.projectCode);
      const matchesWorkType =
        globalSelectedWorkTypes.length === 0 || globalSelectedWorkTypes.includes(workType);
      const matchesBusiness =
        globalSelectedBusinesses.length === 0 || globalSelectedBusinesses.includes(business);
      const matchesProject =
        globalSelectedProjects.length === 0 || globalSelectedProjects.includes(project);
      const matchesProjectName =
        globalSelectedProjectNames.length === 0 ||
        globalSelectedProjectNames.includes(projectName);
      const matchesAssignee =
        globalSelectedAssignees.length === 0 ||
        task.assigneeNames.some((name) => globalSelectedAssignees.includes(name));
      const matchesStatus =
        globalSelectedStatuses.length === 0 || globalSelectedStatuses.includes(task.statusLabel);
      const matchesPhaseWorkstream =
        !phaseFilterActive ||
        globalSelectedPhaseWorkstreams.some(
          (selected) => task.phaseCode === selected || task.workstream === selected
        );

      return (
        matchesWorkType &&
        matchesBusiness &&
        matchesProject &&
        matchesProjectName &&
        matchesAssignee &&
        matchesStatus &&
        matchesPhaseWorkstream
      );
    });
  }, [
    normalizedTasks,
    globalSelectedWorkTypes,
    globalSelectedBusinesses,
    globalSelectedProjects,
    globalSelectedProjectNames,
    globalSelectedAssignees,
    globalSelectedStatuses,
    globalSelectedPhaseWorkstreams,
    phaseWorkstreamKey
  ]);

  const globalTasks = useMemo(() => {
    return baseTasks.filter((task) => matchesTaskDateRange(task, timeBounds));
  }, [baseTasks, timeBounds]);

  const executionTasks = globalTasks;

  const statusWorkloadRows = useMemo<StackedRow[]>(() => {
    const assignees =
      globalSelectedAssignees.length > 0 ? globalSelectedAssignees : assigneeOptions;

    return assignees
      .map((assignee) => {
        const assigneeTasks = executionTasks.filter((task) => task.assigneeNames.includes(assignee));
        const segments = worktimeStatusGroups.map((group) => ({
          label: group.label,
          value: assigneeTasks.filter((task) => group.values.includes(task.statusLabel)).length,
          tone: group.tone
        }));
        const total = segments.reduce((sum, segment) => sum + segment.value, 0);
        return { name: assignee, segments: total > 0 ? segments : [] };
      })
      .filter((row) => row.segments.length > 0);
  }, [executionTasks, globalSelectedAssignees, assigneeOptions]);

  const executionWorkloadRows = useMemo<StackedRow[]>(() => {
    const assignees =
      globalSelectedAssignees.length > 0 ? globalSelectedAssignees : assigneeOptions;

    return assignees
      .map((assignee) => {
        const assigneeTasks = executionTasks.filter((task) => task.assigneeNames.includes(assignee));
        const segments = executionStatusLabels.map((label) => ({
          label,
          value: assigneeTasks.filter((task) => task.statusLabel === label).length,
          tone: statusLabelToneMap[label]
        }));
        const total = segments.reduce((sum, segment) => sum + segment.value, 0);
        return { name: assignee, segments: total > 0 ? segments : [] };
      })
      .filter((row) => row.segments.length > 0);
  }, [executionTasks, globalSelectedAssignees, assigneeOptions]);

  const bottleneckItems = useMemo<BottleneckItem[]>(() => {
    return bottleneckStatusLabels
      .map((label) => ({
        name: label,
        count: executionTasks.filter((task) => task.statusLabel === label).length
      }))
      .filter((item) => item.count > 0);
  }, [executionTasks]);

  const maxBottleneckCount = Math.max(...bottleneckItems.map((item) => item.count), 1);

  const workloadRows = useMemo<WorkloadRow[]>(() => {
    const assignees =
      globalSelectedAssignees.length > 0 ? globalSelectedAssignees : assigneeOptions;

    return assignees.map((assignee) => {
      const assigneeTasks = executionTasks.filter((task) => task.assigneeNames.includes(assignee));
      const estimateTasks = assigneeTasks.filter((task) => task.timeEstimate && task.timeEstimate > 0);
      const taskCount = assigneeTasks.length;
      const estimateCount = estimateTasks.length;
      const totalEstimateHours = estimateTasks.reduce(
        (sum, task) => sum + toEstimateHours(task.timeEstimate ?? null),
        0
      );
      const avgEstimateHours = estimateCount > 0 ? totalEstimateHours / estimateCount : 0;
      const avgEstimateDays = avgEstimateHours / 24;
      const avgHoursPerWorkday =
        estimateCount > 0 && workdayCount > 0 ? totalEstimateHours / workdayCount : 0;
      return {
        name: assignee,
        totalEstimateHours,
        avgEstimateHours,
        avgEstimateDays,
        avgHoursPerWorkday,
        taskCount,
        estimateCount
      };
    });
  }, [executionTasks, globalSelectedAssignees, assigneeOptions, workdayCount]);
  const hasWorkloadData = workloadRows.some((row) => row.taskCount > 0);

  const maxAvgEstimateDays = useMemo(() => {
    const values = workloadRows.map((row) => row.avgEstimateDays);
    return Math.max(...values, slaTargetDays, 1);
  }, [workloadRows]);

  const openTasksCount = useMemo(() => {
    return globalTasks.filter((task) => !isClosedStatus(task)).length;
  }, [globalTasks]);

  const overdueTasksCount = useMemo(() => {
    const now = Date.now();
    return globalTasks.filter(
      (task) => task.dueDate && task.dueDate < now && !isClosedStatus(task)
    ).length;
  }, [globalTasks]);

  const totalTasksCount = globalTasks.length;

  const atRiskTasksCount = useMemo(() => {
    return globalTasks.filter(
      (task) => riskStatusLabels.includes(task.statusLabel) && !isClosedStatus(task)
    ).length;
  }, [globalTasks]);

  const onTrackTasksCount = useMemo(() => {
    return globalTasks.filter(
      (task) =>
        task.statusCategory === "Active" && !task.isOverdue && !riskStatusLabels.includes(task.statusLabel)
    ).length;
  }, [globalTasks]);

  const avgCycleTimeDays = useMemo(() => {
    const completed = globalTasks.filter((task) => task.completedDate && task.createdDate);
    if (completed.length === 0) {
      return 0;
    }
    const totalDays = completed.reduce((sum, task) => {
      const created = task.createdDate ?? 0;
      const completedDate = task.completedDate ?? 0;
      if (!created || !completedDate || completedDate <= created) {
        return sum;
      }
      return sum + (completedDate - created) / dayMs;
    }, 0);
    return totalDays / completed.length;
  }, [globalTasks]);

  const portfolioTasks = useMemo(() => {
    return globalTasks;
  }, [globalTasks]);

  const portfolioProjects = useMemo<PortfolioProject[]>(() => {
    const projects = new Map<string, NormalizedTask[]>();

    portfolioTasks.forEach((task) => {
      const key = getPortfolioKey(task);
      const list = projects.get(key) ?? [];
      list.push(task);
      projects.set(key, list);
    });

    const mapped = Array.from(projects.entries()).map(([key, listTasks]) => {
      const sample = listTasks[0];
      const workType = normalizeOption(sample.workType);
      const business = normalizeOption(sample.businessName);
      const projectName = normalizeOption(sample.projectName ?? sample.listName ?? key);
      const projectCode = normalizeOption(sample.projectCode ?? sample.listName ?? projectName);
      const completed = listTasks.filter((task) => task.statusLabel === "COMPLETE").length;
      const total = listTasks.length;
      const inProgress = listTasks.filter((task) => task.statusCategory === "Active").length;
      const blocked = listTasks.filter(
        (task) => task.statusLabel === "AT RISK" || task.status.toLowerCase().includes("block")
      ).length;
      const overdue = listTasks.filter((task) => task.isOverdue).length;
      const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
      const totalEstimateHours = listTasks.reduce(
        (sum, task) => sum + toEstimateHours(task.timeEstimate ?? null),
        0
      );

      return {
        id: key,
        projectName,
        projectCode,
        workType,
        business,
        completed,
        total,
        inProgress,
        blocked,
        overdue,
        percent,
        totalEstimateHours
      };
    });
    return mapped;
  }, [portfolioTasks]);

  const portfolioOrdered = useMemo(() => {
    const highlightMap = new Map<string, PortfolioProject>();
    const others: PortfolioProject[] = [];

    portfolioProjects.forEach((project) => {
      const key = normalizeProjectKey(project.projectName);
      if (highlightProjectKeySet.has(key)) {
        highlightMap.set(key, project);
      } else {
        others.push(project);
      }
    });

    const highlighted = highlightProjectKeys
      .map((key) => highlightMap.get(key))
      .filter(Boolean) as PortfolioProject[];
    const sortedOthers = [...others].sort(
      (a, b) => b.totalEstimateHours - a.totalEstimateHours
    );

    return [...highlighted, ...sortedOthers];
  }, [portfolioProjects]);

  const portfolioPageCount = useMemo(() => {
    return Math.max(1, Math.ceil(portfolioOrdered.length / portfolioPageSize));
  }, [portfolioOrdered.length]);

  useEffect(() => {
    setPortfolioPage((prev) => Math.min(prev, portfolioPageCount));
  }, [portfolioPageCount]);

  const portfolioPageProjects = useMemo(() => {
    const startIndex = (portfolioPage - 1) * portfolioPageSize;
    return portfolioOrdered.slice(startIndex, startIndex + portfolioPageSize);
  }, [portfolioOrdered, portfolioPage]);

  const portfolioRecordRange = useMemo(() => {
    if (portfolioPageProjects.length === 0) {
      return { start: 0, end: 0 };
    }
    const start = (portfolioPage - 1) * portfolioPageSize + 1;
    const end = start + portfolioPageProjects.length - 1;
    return { start, end };
  }, [portfolioPage, portfolioPageProjects.length]);

  const portfolioBottlenecks = useMemo<StackedRow[]>(() => {
    const stackLabels = statusLabels.filter((label) => label !== "COMPLETE" && label !== "CANCELLED");

    return portfolioPageProjects
      .map((project) => {
        const projectTasks = portfolioTasks.filter((task) => getPortfolioKey(task) === project.id);
        const segments: StackedSegment[] = stackLabels.map((label) => ({
          label,
          value: projectTasks.filter((task) => task.statusLabel === label).length,
          tone: statusLabelToneMap[label]
        }));
        return { name: project.projectName, subtitle: project.projectCode, segments };
      })
      .filter((row) => row.segments.some((segment) => segment.value > 0));
  }, [portfolioPageProjects, portfolioTasks]);

  const executionRows = useMemo<ExecutionRow[]>(() => {
    return executionTasks.map((task) => {
      const isRisk = riskStatusLabels.includes(task.statusLabel);
      const riskFlag = task.isOverdue ? "🔴" : isRisk ? "🟠" : "🟢";
      return {
        id: task.id,
        name: task.name,
        project: getProjectLabel(task),
        assignees: task.assigneeNames.join(", "),
        status: task.statusLabel,
        daysInStatus: getDaysInStatus(task),
        dueDate: task.dueDate,
        riskFlag,
        link: `https://app.clickup.com/t/${task.id}`
      };
    });
  }, [executionTasks]);

  const sortedExecutionRows = useMemo(() => {
    const direction = tableSortDirection === "asc" ? 1 : -1;
    const rows = [...executionRows];
    rows.sort((a, b) => {
      switch (tableSortKey) {
        case "name":
          return a.name.localeCompare(b.name) * direction;
        case "status":
          return a.status.localeCompare(b.status) * direction;
        case "dueDate": {
          const aDue = a.dueDate ?? Number.MAX_SAFE_INTEGER;
          const bDue = b.dueDate ?? Number.MAX_SAFE_INTEGER;
          return (aDue - bDue) * direction;
        }
        case "daysInStatus":
        default:
          return (a.daysInStatus - b.daysInStatus) * direction;
      }
    });
    return rows;
  }, [executionRows, tableSortDirection, tableSortKey]);

  const heroTitle = isExecutionView ? "Execution & Delivery" : "Executive Project Pulse";
  const heroDescription = isExecutionView
    ? "Decision-grade execution control: bottlenecks, workload risk, and delivery momentum."
    : "A premium snapshot of delivery health, phase progress, and portfolio performance across the ClickUp workspace.";

  const getSortLabel = (key: SortKey, label: string) => {
    if (tableSortKey !== key) {
      return label;
    }
    return `${label} ${tableSortDirection === "asc" ? "↑" : "↓"}`;
  };

  return (
    <>
      <Topbar
        title={heroTitle}
        description={heroDescription}
        meta={
          <>
            <div className="hero-chip">Folders: AU · AI · AUI · App · Other_Service</div>
            <div className="hero-chip">Lists: BU-Dept-###-Project-Customer</div>
          </>
        }
      />

        {loading ? <section className="notice">Loading dashboard data...</section> : null}
        {error ? <section className="notice warning">Failed to load data · {error}</section> : null}

        <section className="global-filters sticky">
          <div className="filter-title-row">
            <div className="filter-title">Global Filters</div>
            <button type="button" className="filter-reset" onClick={handleResetFilters}>
              Reset Filters
            </button>
          </div>
          <div className={`global-filter-bar ${isExecutionView ? "execution" : ""}`.trim()}>
            <div className={`filter-row primary ${isExecutionView ? "execution" : ""}`.trim()}>
              <div className="filter-group time-group">
                <div className="filter-label">Time</div>
                <div className="dropdown-row">
                  <FilterDropdown
                    id="time"
                    label="Date Range"
                    summary={timeSummary}
                    openId={openDropdown}
                    onToggle={toggleDropdown}
                  >
                    <div className="range-panel">
                      <div className="range-fields">
                        <div className="range-field">
                          <span className="range-field-label">From</span>
                          <input
                            type="date"
                            className="range-field-input"
                            value={fromDateValue}
                            onChange={(event) =>
                              handleStartRange(clampScaleValue(toDaysAgo(event.target.value)))
                            }
                          />
                        </div>
                        <div className="range-field">
                          <span className="range-field-label">To</span>
                          <input
                            type="date"
                            className="range-field-input"
                            value={toDateValue}
                            onChange={(event) =>
                              handleEndRange(clampScaleValue(toDaysAgo(event.target.value)))
                            }
                          />
                        </div>
                      </div>
                      <div className="range-sliders powerbi">
                        <input
                          type="range"
                          min={timeScaleMin}
                          max={timeScaleMax}
                          value={rangeStartDays}
                          onChange={(event) => handleStartRange(Number(event.target.value))}
                        />
                        <input
                          type="range"
                          min={timeScaleMin}
                          max={timeScaleMax}
                          value={rangeEndDays}
                          onChange={(event) => handleEndRange(Number(event.target.value))}
                        />
                      </div>
                      <div className="range-note">
                        {rangeStartDays} days ago — {rangeEndDays} days ago
                      </div>
                    </div>
                  </FilterDropdown>
                  <FilterDropdown
                    id="period"
                    label="Period"
                    summary={timePreset}
                    openId={openDropdown}
                    onToggle={toggleDropdown}
                  >
                    <div className="dropdown-list">
                      {timePresets.map((preset) => (
                        <button
                          key={preset.value}
                          type="button"
                          className={`dropdown-option ${timePreset === preset.value ? "selected" : ""}`}
                          onClick={() => {
                            handlePresetChange(preset.value);
                            setOpenDropdown(null);
                          }}
                        >
                          <span className="option-label">{preset.value}</span>
                        </button>
                      ))}
                    </div>
                  </FilterDropdown>
                </div>
              </div>
              <div className="filter-group scope-group">
                <div className="filter-label">Scope</div>
                <div className="dropdown-row">
                <FilterDropdown
                  id="workType"
                  label="Work Type"
                  summary={workTypeSummary}
                  openId={openDropdown}
                  onToggle={toggleDropdown}
                >
                  <div className="dropdown-actions">
                    <button
                      type="button"
                      className="dropdown-action"
                      onClick={() => selectAllOptions(workTypeOptions, setGlobalSelectedWorkTypes)}
                    >
                      Select All
                    </button>
                  </div>
                  <div className="dropdown-list">
                    {workTypeOptions.map((workType) => (
                      <label key={workType} className="dropdown-option">
                        <input
                          type="checkbox"
                          checked={globalSelectedWorkTypes.includes(workType)}
                          onChange={() => toggleSelection(workType, setGlobalSelectedWorkTypes)}
                        />
                        <span className="option-label">{workType}</span>
                      </label>
                    ))}
                  </div>
                </FilterDropdown>
                {showBusinessFilter ? (
                  <FilterDropdown
                    id="business"
                    label="Business Name"
                    summary={businessSummary}
                    openId={openDropdown}
                    onToggle={toggleDropdown}
                  >
                    <div className="dropdown-actions">
                      <button
                        type="button"
                        className="dropdown-action"
                        onClick={() => selectAllOptions(businessOptions, setGlobalSelectedBusinesses)}
                      >
                        Select All
                      </button>
                    </div>
                    <div className="dropdown-list">
                      {businessOptions.map((business) => (
                        <label key={business} className="dropdown-option">
                          <input
                            type="checkbox"
                            checked={globalSelectedBusinesses.includes(business)}
                            onChange={() => toggleSelection(business, setGlobalSelectedBusinesses)}
                          />
                          <span className="option-label">{business}</span>
                        </label>
                      ))}
                    </div>
                  </FilterDropdown>
                ) : null}
                {showProjectFilter ? (
                  <FilterDropdown
                    id="project"
                    label="Project"
                    summary={projectSummary}
                    openId={openDropdown}
                    onToggle={toggleDropdown}
                  >
                    <div className="dropdown-actions">
                      <button
                        type="button"
                        className="dropdown-action"
                        onClick={() => selectAllOptions(projectOptions, setGlobalSelectedProjects)}
                      >
                        Select All
                      </button>
                    </div>
                    <div className="dropdown-list">
                      {projectOptions.map((project) => (
                        <label key={project} className="dropdown-option">
                          <input
                            type="checkbox"
                            checked={globalSelectedProjects.includes(project)}
                            onChange={() => toggleSelection(project, setGlobalSelectedProjects)}
                          />
                          <span className="option-label">{project}</span>
                        </label>
                      ))}
                    </div>
                  </FilterDropdown>
                ) : null}
              </div>
            </div>
              <div className="filter-group people-group">
                <div className="filter-label">People</div>
                <div className="dropdown-row">
                  <FilterDropdown
                    id="assignee"
                    label="Assignee"
                    summary={assigneeSummary}
                    openId={openDropdown}
                    onToggle={toggleDropdown}
                  >
                    <div className="dropdown-actions">
                      <button
                        type="button"
                        className="dropdown-action"
                        onClick={() => selectAllOptions(assigneeOptions, setGlobalSelectedAssignees)}
                      >
                        Select All
                      </button>
                    </div>
                    <div className="dropdown-list">
                      {assigneeOptions.map((assignee) => (
                        <label key={assignee} className="dropdown-option">
                          <input
                            type="checkbox"
                            checked={globalSelectedAssignees.includes(assignee)}
                            onChange={() => toggleSelection(assignee, setGlobalSelectedAssignees)}
                          />
                          <span className="option-label">{assignee}</span>
                        </label>
                      ))}
                    </div>
                  </FilterDropdown>
                </div>
              </div>
              <div className="filter-group state-group">
                <div className="filter-label">State</div>
                <div className="dropdown-row">
                  <FilterDropdown
                    id="status"
                    label="Status"
                    summary={statusSummary}
                    openId={openDropdown}
                    onToggle={toggleDropdown}
                    panelClassName="wide"
                  >
                    <div className="dropdown-actions">
                      <button
                        type="button"
                        className="dropdown-action"
                        onClick={() => selectAllOptions(statusLabels, setGlobalSelectedStatuses)}
                      >
                        Select All
                      </button>
                    </div>
                    <div className="dropdown-groups">
                      {statusGroups.map((group) => (
                        <div key={group.label} className="dropdown-group">
                          <div className="dropdown-group-title">{group.label}</div>
                          <div className="dropdown-list">
                            {group.values.map((status) => (
                              <label key={status} className="dropdown-option">
                                <input
                                  type="checkbox"
                                  checked={globalSelectedStatuses.includes(status)}
                                  onChange={() => toggleSelection(status, setGlobalSelectedStatuses)}
                                />
                                <span className="option-label">{status}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </FilterDropdown>
                </div>
              </div>
            </div>
            {showStructureFilter ? (
              <div className="filter-row secondary">
                <div className="filter-group">
                  <div className="filter-label">Structure</div>
                  <div className="dropdown-row">
                    <FilterDropdown
                      id="structure"
                      label="Phase / Workstream"
                      summary={phaseSummary}
                      openId={openDropdown}
                      onToggle={toggleDropdown}
                      panelClassName="wide"
                    >
                      <div className="dropdown-actions">
                        <button
                          type="button"
                          className="dropdown-action"
                          onClick={() =>
                            selectAllOptions(phaseWorkstreamOptions, setGlobalSelectedPhaseWorkstreams)
                          }
                        >
                          Select All
                        </button>
                      </div>
                      <div className="dropdown-list wide">
                        {phaseWorkstreamOptions.map((item) => (
                          <label key={item} className="dropdown-option">
                            <input
                              type="checkbox"
                              checked={globalSelectedPhaseWorkstreams.includes(item)}
                              onChange={() => toggleSelection(item, setGlobalSelectedPhaseWorkstreams)}
                            />
                            <span className="option-label">{phaseLabelMap[item] ?? item}</span>
                          </label>
                        ))}
                      </div>
                    </FilterDropdown>
                  </div>
                </div>
                <div className="filter-group">
                  <div className="filter-label">Project Name</div>
                  <div className="dropdown-row">
                    <FilterDropdown
                      id="projectName"
                      label="Project Name"
                      summary={projectNameSummary}
                      openId={openDropdown}
                      onToggle={toggleDropdown}
                    >
                      <div className="dropdown-actions">
                        <button
                          type="button"
                          className="dropdown-action"
                          onClick={() =>
                            selectAllOptions(projectNameOptions, setGlobalSelectedProjectNames)
                          }
                        >
                          Select All
                        </button>
                      </div>
                      <div className="dropdown-list">
                        {projectNameOptions.map((projectName) => (
                          <label key={projectName} className="dropdown-option">
                            <input
                              type="checkbox"
                              checked={globalSelectedProjectNames.includes(projectName)}
                              onChange={() =>
                                toggleSelection(projectName, setGlobalSelectedProjectNames)
                              }
                            />
                            <span className="option-label">{projectName}</span>
                          </label>
                        ))}
                      </div>
                    </FilterDropdown>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </section>

        <main className="content">
          {isExecutionView ? (
            <>
              <section className="kpi-strip">
                <div className="card kpi-strip-card overdue">
                  <div className="kpi-strip-icon">🔴</div>
                  <div>
                    <div className="kpi-strip-value">{overdueTasksCount}</div>
                    <div className="kpi-strip-label">Overdue Tasks</div>
                  </div>
                </div>
                <div className="card kpi-strip-card risk">
                  <div className="kpi-strip-icon">🟠</div>
                  <div>
                    <div className="kpi-strip-value">{atRiskTasksCount}</div>
                    <div className="kpi-strip-label">At Risk</div>
                  </div>
                </div>
                <div className="card kpi-strip-card track">
                  <div className="kpi-strip-icon">🟢</div>
                  <div>
                    <div className="kpi-strip-value">{onTrackTasksCount}</div>
                    <div className="kpi-strip-label">On Track</div>
                  </div>
                </div>
                <div className="card kpi-strip-card cycle">
                  <div className="kpi-strip-icon">⏱</div>
                  <div>
                    <div className="kpi-strip-value">{formatDays(avgCycleTimeDays)}</div>
                    <div className="kpi-strip-label">Avg Cycle Time (days)</div>
                  </div>
                </div>
              </section>

              <section className="zone">
                <div className="zone-header">
                  <div>
                    <div className="zone-eyebrow">Execution Core</div>
                    <h2>Workload & Bottleneck Zone</h2>
                    <p className="zone-sub">See who is overloaded and which statuses are stuck.</p>
                  </div>
                </div>

                <div className="execution-grid compact">
                  <div className="card exec-card">
                    <div className="card-title">Workload by Status × Assignee</div>
                    <div className="legend">
                      {executionStatusLabels.map((label) => (
                        <span key={label} className="legend-item">
                          <span className={`legend-dot ${statusLabelToneMap[label]}`} />
                          {label}
                        </span>
                      ))}
                    </div>
                    {executionWorkloadRows.length === 0 ? (
                      <div className="empty-state">No data for selected filters.</div>
                    ) : (
                      <div className="stacked-chart">
                        {executionWorkloadRows.map((row) => {
                          const total = row.segments.reduce((sum, segment) => sum + segment.value, 0);
                          return (
                            <div key={row.name} className="stacked-row">
                              <span className="stacked-name">{row.name}</span>
                              <div className="stacked-bar">
                                {row.segments.map((segment) => (
                                  <span
                                    key={segment.label}
                                    className={`stacked-segment ${segment.tone}`}
                                    style={{ width: `${total > 0 ? (segment.value / total) * 100 : 0}%` }}
                                  />
                                ))}
                              </div>
                              <span className="stacked-total">{total}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="card exec-card">
                    <div className="card-title">Bottleneck Status</div>
                    {bottleneckItems.length === 0 ? (
                      <div className="empty-state">No bottlenecks for this filter set.</div>
                    ) : (
                      <div className="list">
                        {bottleneckItems.map((item) => (
                          <div key={item.name} className="bar-row">
                            <span className="bar-name">{item.name}</span>
                            <div className="progress-track compact">
                              <span style={{ width: `${Math.round((item.count / maxBottleneckCount) * 100)}%` }} />
                            </div>
                            <span className="bar-count">{item.count}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </section>

              <section className="zone">
                <div className="zone-header">
                  <div>
                    <div className="zone-eyebrow">Action Zone</div>
                    <h2>Task Aging & Execution Detail</h2>
                    <p className="zone-sub">Track workload time and drill into execution tasks.</p>
                  </div>
                </div>

                <div className="execution-detail-grid">
                  <div className="card exec-card">
                    <div className="card-title">WorkTime by Assignee</div>
                    <div className="table-note">Benchmark line: {slaTargetDays} days</div>
                    {!hasWorkloadData ? (
                      <div className="empty-state">No active tasks for selected filters.</div>
                    ) : (
                      <div className="hbar-list">
                        {workloadRows.map((row) => (
                          <div key={row.name} className="hbar-row">
                            <span className="hbar-label">{row.name}</span>
                            <div className="hbar-track">
                              <span
                                className="hbar-fill"
                                style={{
                                  width: `${Math.min((row.avgEstimateDays / maxAvgEstimateDays) * 100, 100)}%`
                                }}
                              />
                              <span
                                className="hbar-benchmark"
                                style={{ left: `${(slaTargetDays / maxAvgEstimateDays) * 100}%` }}
                              />
                            </div>
                            <span className="hbar-value">{formatDays(row.avgEstimateDays)}d</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="card table-card execution-table span-2">
                    <div className="table-row table-header">
                      <button
                        type="button"
                        className="table-sort"
                        onClick={() => handleTableSort("name")}
                      >
                        {getSortLabel("name", "Task Name")}
                      </button>
                      <span>Project</span>
                      <span>Assignee</span>
                      <button
                        type="button"
                        className="table-sort"
                        onClick={() => handleTableSort("status")}
                      >
                        {getSortLabel("status", "Status")}
                      </button>
                      <button
                        type="button"
                        className="table-sort"
                        onClick={() => handleTableSort("daysInStatus")}
                      >
                        {getSortLabel("daysInStatus", "Days in Status")}
                      </button>
                      <button
                        type="button"
                        className="table-sort"
                        onClick={() => handleTableSort("dueDate")}
                      >
                        {getSortLabel("dueDate", "Due Date")}
                      </button>
                      <span>Risk</span>
                    </div>
                    {sortedExecutionRows.length === 0 ? (
                      <div className="table-empty">No tasks for selected filters.</div>
                    ) : (
                      sortedExecutionRows.map((row) => (
                        <div key={row.id} className="table-row">
                          <div className="table-title">
                            <a className="table-link" href={row.link} target="_blank" rel="noreferrer">
                              {row.name}
                            </a>
                          </div>
                          <span>{row.project}</span>
                          <span>{row.assignees || "Unassigned"}</span>
                          <span className={`status-badge ${statusLabelToneMap[row.status]}`}>
                            {row.status}
                          </span>
                          <span>{formatDays(row.daysInStatus)}</span>
                          <span>{formatLongDate(row.dueDate)}</span>
                          <span className="risk-flag">{row.riskFlag}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </section>
            </>
          ) : (
            <>
              <section className="zone">
            <div className="zone-header">
              <div>
                <div className="zone-eyebrow">Executive Snapshot</div>
                <h2>Header Zone</h2>
                <p className="zone-sub">Big-picture health and momentum at a glance.</p>
              </div>
            </div>
            <div className="kpi-grid">
              <div className="card kpi-card reveal" style={{ animationDelay: "0.05s" }}>
                <div className="kpi-value">{openTasksCount}</div>
                <div className="kpi-label">Open Tasks</div>
              </div>
              <div
                className={`card kpi-card reveal ${overdueTasksCount > 0 ? "warning" : ""}`}
                style={{ animationDelay: "0.1s" }}
              >
                <div className="kpi-value">{overdueTasksCount}</div>
                <div className="kpi-label">Overdue Tasks</div>
              </div>
              <div className="card kpi-card reveal" style={{ animationDelay: "0.15s" }}>
                <div className="kpi-value">{totalTasksCount}</div>
                <div className="kpi-label">Total Tasks</div>
              </div>
            </div>
          </section>

          <section className="zone">
            <div className="zone-header">
              <div>
                <div className="zone-eyebrow">Operational</div>
                <h2>Task Execution Zone</h2>
                <p className="zone-sub">Execution insights aligned with the global filters.</p>
              </div>
            </div>

            <div className="execution-grid">
              <div className="card exec-card">
                <div className="card-head">
                  <div className="card-title">WorkTime by Status × Assignee</div>
                  <div className="legend">
                    {worktimeStatusGroups.map((group) => (
                      <span key={group.label} className="legend-item">
                        <span className={`legend-dot ${group.tone}`} />
                        {group.label}
                      </span>
                    ))}
                  </div>
                </div>
                {statusWorkloadRows.length === 0 ? (
                  <div className="empty-state">No data for selected filters.</div>
                ) : (
                  <div className="stacked-chart">
                    {statusWorkloadRows.map((row) => {
                      const total = row.segments.reduce((sum, segment) => sum + segment.value, 0);
                      return (
                        <div key={row.name} className="stacked-row">
                          <span className="stacked-name">{row.name}</span>
                          <div className="stacked-bar">
                            {row.segments.map((segment) => (
                              <span
                                key={segment.label}
                                className={`stacked-segment ${segment.tone}`}
                                style={{ width: `${total > 0 ? (segment.value / total) * 100 : 0}%` }}
                              />
                            ))}
                          </div>
                          <span className="stacked-total">{total}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="card exec-card">
                <div className="card-title">Bottleneck Status</div>
                {bottleneckItems.length === 0 ? (
                  <div className="empty-state">No bottlenecks for this filter set.</div>
                ) : (
                  <div className="list">
                    {bottleneckItems.map((item) => (
                      <div key={item.name} className="bar-row">
                        <span className="bar-name">{item.name}</span>
                        <div className="progress-track compact">
                          <span style={{ width: `${Math.round((item.count / maxBottleneckCount) * 100)}%` }} />
                        </div>
                        <span className="bar-count">{item.count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="card exec-card wide">
                <div className="card-title">WorkTime by Assignee</div>
                <div className="table-card workload-table worktime-table">
                  <div className="table-row table-header">
                    <span>Assignee</span>
                    <span>Total Est. (hrs)</span>
                    <span>Avg Est / Task (hrs)</span>
                    <span>Avg Hrs / Workday (Mon-Fri)</span>
                    <span>Tasks</span>
                  </div>
                  {!hasWorkloadData ? (
                    <div className="table-empty">No active tasks for selected filters.</div>
                  ) : (
                    workloadRows.map((row) => (
                      <div key={row.name} className="table-row">
                        <div className="table-title">{row.name}</div>
                        <span>{row.estimateCount > 0 ? formatHours(row.totalEstimateHours) : "—"}</span>
                        <span>{row.estimateCount > 0 ? formatHours(row.avgEstimateHours) : "—"}</span>
                        <span>
                          {row.estimateCount > 0 ? formatHours(row.avgHoursPerWorkday) : "—"}
                        </span>
                        <span>{row.taskCount}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className="zone">
            <div className="zone-header">
              <div>
                <div className="zone-eyebrow">Portfolio</div>
                <h2>Portfolio View</h2>
                <p className="zone-sub">Grouped by Project Name with task-level rollups.</p>
              </div>
            </div>

            <div className="portfolio-grid">
              <div className="card table-card portfolio-table span-2">
                <div className="table-row table-header">
                  <span>Project Name</span>
                  <span>Work Type</span>
                  <span>Business</span>
                  <span>% Done</span>
                  <span>In Progress</span>
                  <span>Blocked</span>
                  <span>Overdue</span>
                  <span>Total Est. (hrs)</span>
                  <span>Man-days</span>
                </div>
                {portfolioPageProjects.length === 0 ? (
                  <div className="table-empty">No projects for selected filters.</div>
                ) : (
                  portfolioPageProjects.map((project) => {
                    const isHighlighted = isHighlightedProject(project.projectName);
                    return (
                      <div
                        key={project.id}
                        className={`table-row ${isHighlighted ? "highlight" : ""}`.trim()}
                      >
                        <div>
                          <div
                            className={`table-title ${isHighlighted ? "with-star" : ""}`.trim()}
                          >
                            {isHighlighted ? (
                              <span className="highlight-star" aria-hidden="true">
                                ★
                              </span>
                            ) : null}
                            {project.projectName}
                          </div>
                          <div className="table-subtitle">{project.projectCode}</div>
                        </div>
                      <span className="chip soft">{project.workType}</span>
                      <span className="chip soft">{project.business}</span>
                      <div className="progress-inline">
                        <div className="progress-track compact">
                          <span style={{ width: `${project.percent}%` }} />
                        </div>
                        <span className="progress-value">{project.percent}%</span>
                      </div>
                      <span>{project.inProgress}</span>
                      <span>{project.blocked}</span>
                      <span>{project.overdue}</span>
                      <span>{formatHours(project.totalEstimateHours)}</span>
                      <span>{formatMandays(project.totalEstimateHours)}</span>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="card list-card">
                <div className="card-title">Progress by Project</div>
                {portfolioPageProjects.length === 0 ? (
                  <div className="empty-state">No projects to show.</div>
                ) : (
                  <div className="list">
                    {portfolioPageProjects.map((project) => {
                      const isHighlighted = isHighlightedProject(project.projectName);
                      return (
                        <div
                          key={project.id}
                          className={`bar-row ${isHighlighted ? "highlight" : ""}`.trim()}
                        >
                          <div className="bar-label">
                            <span
                              className={`bar-name ${isHighlighted ? "with-star" : ""}`.trim()}
                            >
                              {isHighlighted ? (
                                <span className="highlight-star" aria-hidden="true">
                                  ★
                                </span>
                              ) : null}
                              {project.projectName}
                            </span>
                            <div className="table-subtitle">{project.projectCode}</div>
                          </div>
                        <div className="progress-track compact">
                          <span style={{ width: `${project.percent}%` }} />
                        </div>
                        <span className="bar-count">{project.percent}%</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="card list-card">
                <div className="card-title">Bottleneck by Project</div>
                {portfolioBottlenecks.length === 0 ? (
                  <div className="empty-state">No bottlenecks for selected projects.</div>
                ) : (
                  <div className="stacked-chart">
                    {portfolioBottlenecks.map((row) => {
                      const total = row.segments.reduce((sum, segment) => sum + segment.value, 0);
                      const isHighlighted = isHighlightedProject(row.name);
                      return (
                        <div
                          key={row.name}
                          className={`stacked-row ${isHighlighted ? "highlight" : ""}`.trim()}
                        >
                          <div className="stacked-label">
                            <span
                              className={`stacked-name ${isHighlighted ? "with-star" : ""}`.trim()}
                            >
                              {isHighlighted ? (
                                <span className="highlight-star" aria-hidden="true">
                                  ★
                                </span>
                              ) : null}
                              {row.name}
                            </span>
                            {row.subtitle ? (
                              <div className="table-subtitle">{row.subtitle}</div>
                            ) : null}
                          </div>
                          <div className="stacked-bar">
                            {row.segments.map((segment) => (
                              <span
                                key={`${row.name}-${segment.label}`}
                                className={`stacked-segment ${segment.tone}`}
                                style={{ width: `${total > 0 ? (segment.value / total) * 100 : 0}%` }}
                              />
                            ))}
                          </div>
                          <span className="stacked-total">{total}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            <div className="portfolio-pagination">
              <div className="pagination-summary">
                SHOWING {portfolioRecordRange.start}-{portfolioRecordRange.end} OF{" "}
                {portfolioOrdered.length} RECORDS • {portfolioPageSize} PER PAGE
              </div>
              <div className="pagination-controls">
                <button
                  type="button"
                  className="chip soft"
                  onClick={() => setPortfolioPage((prev) => Math.max(1, prev - 1))}
                  disabled={portfolioPage <= 1}
                >
                  Previous
                </button>
                <span className="pagination-label">
                  Page {portfolioPage} / {portfolioPageCount}
                </span>
                <button
                  type="button"
                  className="chip soft"
                  onClick={() => setPortfolioPage((prev) => Math.min(portfolioPageCount, prev + 1))}
                  disabled={portfolioPage >= portfolioPageCount}
                >
                  Next
                </button>
              </div>
            </div>
          </section>
            </>
          )}
        </main>
    </>
  );
}

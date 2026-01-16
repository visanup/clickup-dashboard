import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import Topbar from "../components/layout/Topbar";
import { useDashboardData } from "../hooks/useDashboardData";
import type { DashboardTask } from "../types/dashboard";
import { formatDateInput, formatDays, formatShortDate } from "../utils/formatters";

type RiskCategory = "Tech" | "Resource" | "Vendor" | "Business" | "Compliance";
type DependencyType = "Internal" | "External";
type RiskStatus = "Open" | "Mitigated" | "Closed";
type ImpactLevel = "Low" | "Medium" | "High";
type ProbabilityLevel = "Low" | "Medium" | "High";
type SeverityLevel = "Low" | "Medium" | "High";

type StatusLabel =
  | "TO DO"
  | "PLANNING"
  | "ON HOLD"
  | "IN PROGRESS"
  | "AT RISK"
  | "UPDATE REQUIRED"
  | "COMPLETE"
  | "CANCELLED";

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
  assigneeNames: string[];
  projectLabel: string;
  projectName: string;
  createdDate: number | null;
  daysInStatus: number;
  isOverdue: boolean;
  riskCategory: RiskCategory;
  dependencyType: DependencyType;
  riskStatus: RiskStatus;
  impact: ImpactLevel;
  probability: ProbabilityLevel;
  severity: SeverityLevel;
  exposure: number;
};

type ExposureRow = {
  category: RiskCategory;
  value: number;
};

type BottleneckRow = {
  owner: string;
  blocked: number;
  avgDelay: number;
};

type ActionRow = {
  id: string;
  name: string;
  project: string;
  projectName: string;
  owner: string;
  impact: ImpactLevel;
  probability: ProbabilityLevel;
  exposure: number;
  mitigation: string;
  status: RiskStatus;
  dueDate: number | null;
  isOverdue: boolean;
  link: string;
};

type SortKey = "impact" | "exposure" | "dueDate";

type HeatmapSelection = {
  impact: ImpactLevel;
  probability: ProbabilityLevel;
};

const riskCategories: RiskCategory[] = ["Tech", "Resource", "Vendor", "Business", "Compliance"];
const dependencyTypes: DependencyType[] = ["Internal", "External"];
const riskStatuses: RiskStatus[] = ["Open", "Mitigated", "Closed"];
const impactLevels: ImpactLevel[] = ["High", "Medium", "Low"];
const probabilityLevels: ProbabilityLevel[] = ["Low", "Medium", "High"];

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

const dayMs = 24 * 60 * 60 * 1000;
const timeScaleMin = 0;
const timeScaleMax = 365;
const costPerManday = 1000;

const normalizeOption = (value: string | null | undefined) => value?.trim() || "Unknown";

const normalizeAssigneeName = (name: string) => {
  const normalized = name.trim();
  if (normalized.toLowerCase() === "amandtaowsoam") {
    return "AmnadTaowsoam";
  }
  if (normalized.toLowerCase() === "unassigned" || normalized.toLowerCase() === "unassignee") {
    return "Unassigned";
  }
  return normalized || "Unassigned";
};

const getAssigneeNames = (task: DashboardTask) => {
  if (!task.assignees || task.assignees.length === 0) {
    return ["Unassigned"];
  }
  const normalized = task.assignees.map((assignee) =>
    normalizeAssigneeName(assignee.name || "Unassigned")
  );
  return normalized.length > 0 ? normalized : ["Unassigned"];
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

const getDaysInStatus = (task: DashboardTask, createdDate: number | null) => {
  if (task.totalTimeInStatus && task.totalTimeInStatus > 0) {
    return task.totalTimeInStatus / dayMs;
  }
  if (createdDate) {
    return (Date.now() - createdDate) / dayMs;
  }
  return 0;
};

const toMandays = (task: DashboardTask) => {
  if (!task.timeEstimate) {
    return 0;
  }
  return task.timeEstimate / (60 * 60 * 1000) / 8;
};

const hashString = (value: string) => {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash);
};

const inferRiskCategory = (task: DashboardTask) => {
  const workType = normalizeOption(task.workType).toLowerCase();
  const business = normalizeOption(task.businessName).toLowerCase();
  const department = normalizeOption(task.departmentName).toLowerCase();
  if (department.includes("compliance") || business.includes("compliance")) {
    return "Compliance";
  }
  if (department.includes("vendor") || business.includes("vendor") || workType.includes("vendor")) {
    return "Vendor";
  }
  if (
    workType.includes("ai") ||
    workType.includes("automation") ||
    workType === "au" ||
    workType === "ai"
  ) {
    return "Tech";
  }
  if (workType.includes("app") || workType.includes("aui")) {
    return "Resource";
  }
  if (department.includes("business") || business.includes("business")) {
    return "Business";
  }
  return riskCategories[hashString(task.id) % riskCategories.length];
};

const inferDependencyType = (task: DashboardTask) => {
  const combined = `${normalizeOption(task.customerName)} ${normalizeOption(
    task.businessName
  )} ${normalizeOption(task.departmentName)} ${normalizeOption(task.listName)}`.toLowerCase();
  if (combined.includes("vendor") || combined.includes("external") || combined.includes("customer")) {
    return "External";
  }
  return hashString(task.id) % 2 === 0 ? "Internal" : "External";
};

const inferRiskStatus = (statusLabel: StatusLabel, isOverdue: boolean) => {
  if (statusLabel === "COMPLETE" || statusLabel === "CANCELLED") {
    return "Closed";
  }
  if (statusLabel === "AT RISK" || statusLabel === "UPDATE REQUIRED" || statusLabel === "ON HOLD") {
    return "Open";
  }
  if (isOverdue) {
    return "Open";
  }
  if (statusLabel === "TO DO" || statusLabel === "PLANNING") {
    return "Open";
  }
  return "Mitigated";
};

const inferImpact = (task: DashboardTask, daysInStatus: number) => {
  const priority = normalizeOption(task.priority).toLowerCase();
  if (priority.includes("urgent") || priority.includes("high")) {
    return "High";
  }
  if (priority.includes("low")) {
    return "Low";
  }
  const mandays = Math.max(toMandays(task), daysInStatus / 2);
  if (mandays >= 8) {
    return "High";
  }
  if (mandays >= 4) {
    return "Medium";
  }
  return "Low";
};

const inferProbability = (statusLabel: StatusLabel, isOverdue: boolean, daysInStatus: number) => {
  if (statusLabel === "AT RISK" || statusLabel === "UPDATE REQUIRED" || isOverdue) {
    return "High";
  }
  if (statusLabel === "ON HOLD" || daysInStatus >= 14) {
    return "Medium";
  }
  return "Low";
};

const impactScoreMap: Record<ImpactLevel, number> = { Low: 1, Medium: 2, High: 3 };
const probabilityScoreMap: Record<ProbabilityLevel, number> = { Low: 1, Medium: 2, High: 3 };

const getSeverity = (impact: ImpactLevel, probability: ProbabilityLevel): SeverityLevel => {
  const score = impactScoreMap[impact] + probabilityScoreMap[probability];
  if (score >= 5) {
    return "High";
  }
  if (score >= 3) {
    return "Medium";
  }
  return "Low";
};

const getExposure = (task: DashboardTask, severity: SeverityLevel, daysInStatus: number) => {
  const baseMandays = Math.max(toMandays(task), daysInStatus / 2, 0.5);
  const multiplier = severity === "High" ? 1.4 : severity === "Medium" ? 0.9 : 0.5;
  return baseMandays * costPerManday * multiplier;
};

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
    return true;
  }
  return timestamp >= bounds.start && timestamp <= bounds.end;
};

const summarizeSelection = (selected: string[], options: string[], allLabel: string) => {
  if (selected.length === 0) {
    return "None";
  }
  if (selected.length >= options.length) {
    return allLabel;
  }
  if (selected.length <= 2) {
    return selected.join(", ");
  }
  return `${selected.length} selected`;
};

const selectAllOptions = (options: string[], setter: (value: string[]) => void) => {
  setter([...options]);
};

const toggleSelection = (
  value: string,
  setter: (value: string[] | ((prev: string[]) => string[])) => void
) => {
  setter((prev) => (prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]));
};

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "THB",
    maximumFractionDigits: 0
  }).format(value);
};

const formatPercent = (value: number) => {
  if (!Number.isFinite(value)) {
    return "N/A";
  }
  return `${Math.round(value * 100)}%`;
};

const formatMonths = (value: number) => {
  if (!Number.isFinite(value) || value <= 0) {
    return "N/A";
  }
  return `${Math.round(value)} mo`;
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
        <span className="dropdown-caret">v</span>
      </button>
      <div className={`dropdown-panel ${panelClassName ?? ""}`.trim()}>{children}</div>
    </div>
  );
};

export default function RiskDependency() {
  const { data, error, loading } = useDashboardData();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [rangeStartDays, setRangeStartDays] = useState(60);
  const [rangeEndDays, setRangeEndDays] = useState(0);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedOwners, setSelectedOwners] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedDependencyTypes, setSelectedDependencyTypes] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [heatmapSelection, setHeatmapSelection] = useState<HeatmapSelection | null>(null);
  const [tableSort, setTableSort] = useState<{ key: SortKey; direction: "asc" | "desc" }>({
    key: "exposure",
    direction: "desc"
  });

  const initializedFilters = useRef(false);

  const toggleDropdown = (id: string) => {
    setOpenDropdown((prev) => (prev === id ? null : id));
  };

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
    return tasks.map((task) => {
      const statusLabel = normalizeStatusLabel(task.status, task.statusType);
      const assigneeNames = getAssigneeNames(task);
      const projectLabel = normalizeOption(task.projectCode ?? task.listName ?? task.projectName);
      const projectName = normalizeOption(task.projectName ?? task.listName ?? task.projectCode);
      const createdDate = task.createdDate ?? task.startDate ?? task.dueDate ?? null;
      const daysInStatus = getDaysInStatus(task, createdDate);
      const isOverdue =
        !!task.dueDate &&
        task.dueDate < Date.now() &&
        statusLabel !== "COMPLETE" &&
        statusLabel !== "CANCELLED";
      const riskCategory = inferRiskCategory(task);
      const dependencyType = inferDependencyType(task);
      const riskStatus = inferRiskStatus(statusLabel, isOverdue);
      const impact = inferImpact(task, daysInStatus);
      const probability = inferProbability(statusLabel, isOverdue, daysInStatus);
      const severity = getSeverity(impact, probability);
      const exposure = getExposure(task, severity, daysInStatus);

      return {
        ...task,
        statusLabel,
        assigneeNames,
        projectLabel,
        projectName,
        createdDate,
        daysInStatus,
        isOverdue,
        riskCategory,
        dependencyType,
        riskStatus,
        impact,
        probability,
        severity,
        exposure
      };
    });
  }, [tasks]);

  const projectOptions = useMemo(() => {
    const set = new Set<string>();
    normalizedTasks.forEach((task) => set.add(task.projectLabel));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [normalizedTasks]);

  const ownerOptions = useMemo(() => {
    const set = new Set<string>();
    normalizedTasks.forEach((task) => {
      task.assigneeNames.forEach((owner) => set.add(owner));
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [normalizedTasks]);

  useEffect(() => {
    if (initializedFilters.current) {
      return;
    }
    if (!data && normalizedTasks.length === 0) {
      return;
    }
    setSelectedProjects(projectOptions);
    setSelectedOwners(ownerOptions);
    setSelectedCategories(riskCategories);
    setSelectedDependencyTypes(dependencyTypes);
    setSelectedStatuses(riskStatuses);
    initializedFilters.current = true;
  }, [data, normalizedTasks.length, projectOptions, ownerOptions]);

  const timeBounds = useMemo(
    () => getScaleRangeBounds(rangeStartDays, rangeEndDays, new Date()),
    [rangeStartDays, rangeEndDays]
  );

  const filteredTasks = useMemo(() => {
    return normalizedTasks
      .filter((task) => {
        if (!matchesDateRange(task.createdDate, timeBounds)) {
          return false;
        }
        if (selectedProjects.length > 0 && !selectedProjects.includes(task.projectLabel)) {
          return false;
        }
        if (
          selectedOwners.length > 0 &&
          !task.assigneeNames.some((owner) => selectedOwners.includes(owner))
        ) {
          return false;
        }
        if (selectedCategories.length > 0 && !selectedCategories.includes(task.riskCategory)) {
          return false;
        }
        if (
          selectedDependencyTypes.length > 0 &&
          !selectedDependencyTypes.includes(task.dependencyType)
        ) {
          return false;
        }
        if (selectedStatuses.length > 0 && !selectedStatuses.includes(task.riskStatus)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.projectLabel.localeCompare(b.projectLabel));
  }, [
    normalizedTasks,
    selectedProjects,
    selectedOwners,
    selectedCategories,
    selectedDependencyTypes,
    selectedStatuses,
    timeBounds
  ]);

  const activeRiskTasks = filteredTasks.filter((task) => task.riskStatus !== "Closed");
  const highRiskCount = activeRiskTasks.filter((task) => task.severity === "High").length;
  const mediumRiskCount = activeRiskTasks.filter((task) => task.severity === "Medium").length;

  const dependencyTasks = filteredTasks.filter(
    (task) => task.parentId || task.dependencyType === "External"
  );
  const openDependencies = dependencyTasks.filter((task) => task.riskStatus === "Open").length;

  const financialExposure = activeRiskTasks
    .filter((task) => task.riskStatus === "Open")
    .reduce((sum, task) => sum + task.exposure, 0);

  const totalMandays = filteredTasks.reduce((sum, task) => sum + toMandays(task), 0);
  const baseCost = totalMandays * costPerManday;

  const overallStatus =
    highRiskCount >= 5 || financialExposure > baseCost * 0.3
      ? "Critical"
      : highRiskCount > 0 || mediumRiskCount >= 4
        ? "Watch"
        : "Healthy";

  const overallTone =
    overallStatus === "Healthy" ? "status-healthy" : overallStatus === "Watch" ? "status-watch" : "status-stop";

  const exposureByCategory = useMemo<ExposureRow[]>(() => {
    const map = new Map<RiskCategory, number>();
    riskCategories.forEach((category) => map.set(category, 0));
    activeRiskTasks.forEach((task) => {
      map.set(task.riskCategory, (map.get(task.riskCategory) ?? 0) + task.exposure);
    });
    return Array.from(map.entries()).map(([category, value]) => ({ category, value }));
  }, [activeRiskTasks]);

  const maxExposure = Math.max(1, ...exposureByCategory.map((row) => row.value));

  const heatmapMatrix = useMemo(() => {
    const matrix: Record<ImpactLevel, Record<ProbabilityLevel, number>> = {
      High: { Low: 0, Medium: 0, High: 0 },
      Medium: { Low: 0, Medium: 0, High: 0 },
      Low: { Low: 0, Medium: 0, High: 0 }
    };
    activeRiskTasks.forEach((task) => {
      matrix[task.impact][task.probability] += 1;
    });
    return matrix;
  }, [activeRiskTasks]);

  const bottleneckRows = useMemo<BottleneckRow[]>(() => {
    const map = new Map<string, { total: number; delay: number }>();
    dependencyTasks.forEach((task) => {
      const owner = task.assigneeNames[0] ?? "Unassigned";
      const current = map.get(owner) ?? { total: 0, delay: 0 };
      const isOpen = task.riskStatus === "Open";
      map.set(owner, {
        total: current.total + (isOpen ? 1 : 0),
        delay: current.delay + (isOpen ? task.daysInStatus : 0)
      });
    });
    return Array.from(map.entries())
      .map(([owner, data]) => ({
        owner,
        blocked: data.total,
        avgDelay: data.total > 0 ? data.delay / data.total : 0
      }))
      .filter((row) => row.blocked > 0)
      .sort((a, b) => b.blocked - a.blocked)
      .slice(0, 6);
  }, [dependencyTasks]);

  const maxBlocked = Math.max(1, ...bottleneckRows.map((row) => row.blocked));

  const networkNodes = useMemo(() => {
    const owners = bottleneckRows.slice(0, 4);
    const angleStep = owners.length > 0 ? (Math.PI * 2) / owners.length : Math.PI / 2;
    const radius = 32;
    const nodes = owners.map((owner, index) => ({
      id: owner.owner,
      label: owner.owner,
      x: 50 + radius * Math.cos(index * angleStep),
      y: 50 + radius * Math.sin(index * angleStep),
      critical: owner.blocked >= 3
    }));
    return [
      { id: "core", label: "Core Program", x: 50, y: 50, critical: highRiskCount >= 3 },
      ...nodes
    ];
  }, [bottleneckRows, highRiskCount]);

  const networkLinks = useMemo(() => {
    return networkNodes
      .filter((node) => node.id !== "core")
      .map((node) => ({ from: "core", to: node.id, critical: node.critical }));
  }, [networkNodes]);

  const roiBaseReturn = baseCost * (0.7 + activeRiskTasks.length * 0.01);
  const riskImpactRatio = baseCost > 0 ? financialExposure / baseCost : 0;
  const expectedReturn = roiBaseReturn * (1 - Math.min(riskImpactRatio * 0.4, 0.4));

  const scenarioBars = [
    { label: "Best Case", value: baseCost > 0 ? (roiBaseReturn * 1.15 - baseCost) / baseCost : 0, tone: "positive" },
    { label: "Expected", value: baseCost > 0 ? (expectedReturn - baseCost) / baseCost : 0, tone: "neutral" },
    { label: "Worst Case", value: baseCost > 0 ? (roiBaseReturn * 0.7 - baseCost) / baseCost : 0, tone: "negative" }
  ];

  const maxScenario = Math.max(0.2, ...scenarioBars.map((item) => Math.abs(item.value)));

  const plannedPayback = roiBaseReturn > 0 ? (baseCost * 12) / roiBaseReturn : 0;
  const riskAdjustedPayback = plannedPayback * (1 + Math.min(riskImpactRatio, 0.6));

  const impactScore = (impact: ImpactLevel) => impactScoreMap[impact];

  const actionRows = useMemo<ActionRow[]>(() => {
    const mitigationMap: Record<RiskCategory, string> = {
      Tech: "Review architecture and add safeguards",
      Resource: "Rebalance capacity with squad leads",
      Vendor: "Escalate vendor SLA and dependencies",
      Business: "Align scope with business owner",
      Compliance: "Run compliance review and sign-off"
    };

    return activeRiskTasks.map((task) => ({
      id: task.id,
      name: task.name,
      project: task.projectLabel,
      projectName: task.projectName,
      owner: task.assigneeNames[0] ?? "Unassigned",
      impact: task.impact,
      probability: task.probability,
      exposure: task.exposure,
      mitigation: mitigationMap[task.riskCategory],
      status: task.riskStatus,
      dueDate: task.dueDate,
      isOverdue: task.isOverdue,
      link: `https://app.clickup.com/t/${task.id}`
    }));
  }, [activeRiskTasks]);

  const filteredActionRows = useMemo(() => {
    if (!heatmapSelection) {
      return actionRows;
    }
    return actionRows.filter(
      (row) =>
        row.impact === heatmapSelection.impact && row.probability === heatmapSelection.probability
    );
  }, [actionRows, heatmapSelection]);

  const sortedActionRows = useMemo(() => {
    const direction = tableSort.direction === "asc" ? 1 : -1;
    const rows = [...filteredActionRows];
    rows.sort((a, b) => {
      switch (tableSort.key) {
        case "impact":
          return (impactScore(a.impact) - impactScore(b.impact)) * direction;
        case "dueDate": {
          const aDue = a.dueDate ?? Number.MAX_SAFE_INTEGER;
          const bDue = b.dueDate ?? Number.MAX_SAFE_INTEGER;
          return (aDue - bDue) * direction;
        }
        case "exposure":
        default:
          return (a.exposure - b.exposure) * direction;
      }
    });
    return rows;
  }, [filteredActionRows, tableSort, impactScore]);

  const handleSort = (key: SortKey) => {
    setTableSort((prev) => {
      if (prev.key === key) {
        return { key, direction: prev.direction === "asc" ? "desc" : "asc" };
      }
      return { key, direction: "desc" };
    });
  };

  const handleResetFilters = () => {
    setRangeStartDays(60);
    setRangeEndDays(0);
    setSelectedProjects(projectOptions);
    setSelectedOwners(ownerOptions);
    setSelectedCategories(riskCategories);
    setSelectedDependencyTypes(dependencyTypes);
    setSelectedStatuses(riskStatuses);
    setHeatmapSelection(null);
  };

  const projectSummary = summarizeSelection(selectedProjects, projectOptions, "All Projects");
  const ownerSummary = summarizeSelection(selectedOwners, ownerOptions, "All Owners");
  const categorySummary = summarizeSelection(selectedCategories, riskCategories, "All Categories");
  const dependencySummary = summarizeSelection(selectedDependencyTypes, dependencyTypes, "All Types");
  const statusSummary = summarizeSelection(selectedStatuses, riskStatuses, "All Statuses");

  const heroMeta = (
    <>
      <div className="hero-chip">Exposure {formatCurrency(financialExposure)}</div>
      <div className="hero-chip">Open Risks {highRiskCount + mediumRiskCount}</div>
      <div className="hero-chip">Open Dependencies {openDependencies}</div>
    </>
  );

  const selectionLabel = heatmapSelection
    ? `Impact ${heatmapSelection.impact} / Probability ${heatmapSelection.probability}`
    : "";

  const riskLevelsByImpact = (impact: ImpactLevel, probability: ProbabilityLevel) => {
    const score = impactScoreMap[impact] + probabilityScoreMap[probability] - 2;
    return Math.max(0, Math.min(4, score));
  };

  return (
    <>
      <Topbar
        title="Risk & Dependency"
        description="A live board for identifying risk exposure, dependency bottlenecks, and financial impact."
        meta={heroMeta}
      />

      {loading ? <section className="notice">Loading dashboard data...</section> : null}
      {error ? <section className="notice warning">Failed to load data - {error}</section> : null}

      <section className="global-filters sticky">
        <div className="filter-title-row">
          <div className="filter-title">Global Filters</div>
          <button type="button" className="filter-reset" onClick={handleResetFilters}>
            Reset Filters
          </button>
        </div>
        <div className="global-filter-bar execution">
          <div className="filter-row primary execution">
            <div className="filter-group">
              <div className="filter-label">Date Range</div>
              <div className="dropdown-row">
                <FilterDropdown
                  id="date"
                  label="Range"
                  summary={`${rangeStartDays}d to ${rangeEndDays}d ago`}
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
                          value={formatDateInput(Date.now() - rangeStartDays * dayMs)}
                          onChange={(event) =>
                            setRangeStartDays(clampScaleValue(toDaysAgo(event.target.value)))
                          }
                        />
                      </div>
                      <div className="range-field">
                        <span className="range-field-label">To</span>
                        <input
                          type="date"
                          className="range-field-input"
                          value={formatDateInput(Date.now() - rangeEndDays * dayMs)}
                          onChange={(event) =>
                            setRangeEndDays(clampScaleValue(toDaysAgo(event.target.value)))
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
                        onChange={(event) => setRangeStartDays(Number(event.target.value))}
                      />
                      <input
                        type="range"
                        min={timeScaleMin}
                        max={timeScaleMax}
                        value={rangeEndDays}
                        onChange={(event) => setRangeEndDays(Number(event.target.value))}
                      />
                    </div>
                    <div className="range-note">Drag sliders to adjust the analysis window.</div>
                  </div>
                </FilterDropdown>
              </div>
            </div>
            <div className="filter-group">
              <div className="filter-label">Project</div>
              <div className="dropdown-row">
                <FilterDropdown
                  id="project"
                  label="Project"
                  summary={projectSummary}
                  openId={openDropdown}
                  onToggle={toggleDropdown}
                  panelClassName="wide"
                >
                  <div className="dropdown-actions">
                    <button
                      type="button"
                      className="dropdown-action"
                      onClick={() => selectAllOptions(projectOptions, setSelectedProjects)}
                    >
                      Select all
                    </button>
                  </div>
                  <div className="dropdown-list wide">
                    {projectOptions.map((project) => (
                      <label key={project} className="dropdown-option">
                        <input
                          type="checkbox"
                          checked={selectedProjects.includes(project)}
                          onChange={() => toggleSelection(project, setSelectedProjects)}
                        />
                        <span className="option-label">{project}</span>
                      </label>
                    ))}
                  </div>
                </FilterDropdown>
              </div>
            </div>
            <div className="filter-group">
              <div className="filter-label">Risk Owner</div>
              <div className="dropdown-row">
                <FilterDropdown
                  id="owner"
                  label="Owner"
                  summary={ownerSummary}
                  openId={openDropdown}
                  onToggle={toggleDropdown}
                  panelClassName="wide"
                >
                  <div className="dropdown-actions">
                    <button
                      type="button"
                      className="dropdown-action"
                      onClick={() => selectAllOptions(ownerOptions, setSelectedOwners)}
                    >
                      Select all
                    </button>
                  </div>
                  <div className="dropdown-list wide">
                    {ownerOptions.map((owner) => (
                      <label key={owner} className="dropdown-option">
                        <input
                          type="checkbox"
                          checked={selectedOwners.includes(owner)}
                          onChange={() => toggleSelection(owner, setSelectedOwners)}
                        />
                        <span className="option-label">{owner}</span>
                      </label>
                    ))}
                  </div>
                </FilterDropdown>
              </div>
            </div>
            <div className="filter-group">
              <div className="filter-label">Risk Category</div>
              <div className="dropdown-row">
                <FilterDropdown
                  id="category"
                  label="Category"
                  summary={categorySummary}
                  openId={openDropdown}
                  onToggle={toggleDropdown}
                >
                  <div className="dropdown-actions">
                    <button
                      type="button"
                      className="dropdown-action"
                      onClick={() => selectAllOptions(riskCategories, setSelectedCategories)}
                    >
                      Select all
                    </button>
                  </div>
                  <div className="dropdown-list">
                    {riskCategories.map((category) => (
                      <label key={category} className="dropdown-option">
                        <input
                          type="checkbox"
                          checked={selectedCategories.includes(category)}
                          onChange={() => toggleSelection(category, setSelectedCategories)}
                        />
                        <span className="option-label">{category}</span>
                      </label>
                    ))}
                  </div>
                </FilterDropdown>
              </div>
            </div>
            <div className="filter-group">
              <div className="filter-label">Dependency Type</div>
              <div className="dropdown-row">
                <FilterDropdown
                  id="dependency"
                  label="Dependency"
                  summary={dependencySummary}
                  openId={openDropdown}
                  onToggle={toggleDropdown}
                >
                  <div className="dropdown-actions">
                    <button
                      type="button"
                      className="dropdown-action"
                      onClick={() => selectAllOptions(dependencyTypes, setSelectedDependencyTypes)}
                    >
                      Select all
                    </button>
                  </div>
                  <div className="dropdown-list">
                    {dependencyTypes.map((type) => (
                      <label key={type} className="dropdown-option">
                        <input
                          type="checkbox"
                          checked={selectedDependencyTypes.includes(type)}
                          onChange={() => toggleSelection(type, setSelectedDependencyTypes)}
                        />
                        <span className="option-label">{type}</span>
                      </label>
                    ))}
                  </div>
                </FilterDropdown>
              </div>
            </div>
            <div className="filter-group">
              <div className="filter-label">Status</div>
              <div className="dropdown-row">
                <FilterDropdown
                  id="status"
                  label="Status"
                  summary={statusSummary}
                  openId={openDropdown}
                  onToggle={toggleDropdown}
                >
                  <div className="dropdown-actions">
                    <button
                      type="button"
                      className="dropdown-action"
                      onClick={() => selectAllOptions(riskStatuses, setSelectedStatuses)}
                    >
                      Select all
                    </button>
                  </div>
                  <div className="dropdown-list">
                    {riskStatuses.map((status) => (
                      <label key={status} className="dropdown-option">
                        <input
                          type="checkbox"
                          checked={selectedStatuses.includes(status)}
                          onChange={() => toggleSelection(status, setSelectedStatuses)}
                        />
                        <span className="option-label">{status}</span>
                      </label>
                    ))}
                  </div>
                </FilterDropdown>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="kpi-strip">
        <div className="card kpi-strip-card overdue">
          <div className="kpi-strip-icon">High</div>
          <div>
            <div className="kpi-strip-value">{highRiskCount}</div>
            <div className="kpi-strip-label">High Risks</div>
          </div>
        </div>
        <div className="card kpi-strip-card risk">
          <div className="kpi-strip-icon">Medium</div>
          <div>
            <div className="kpi-strip-value">{mediumRiskCount}</div>
            <div className="kpi-strip-label">Medium Risks</div>
          </div>
        </div>
        <div className="card kpi-strip-card track">
          <div className="kpi-strip-icon">Link</div>
          <div>
            <div className="kpi-strip-value">{openDependencies}</div>
            <div className="kpi-strip-label">Open Dependencies</div>
          </div>
        </div>
        <div className="card kpi-strip-card cycle">
          <div className="kpi-strip-icon">Impact</div>
          <div>
            <div className="kpi-strip-value">{formatCurrency(financialExposure)}</div>
            <div className="kpi-strip-label">Financial Exposure</div>
          </div>
        </div>
        <div className="card kpi-strip-card">
          <div className="kpi-strip-icon">Status</div>
          <div>
            <div className={`kpi-strip-value badge ${overallTone}`}>{overallStatus}</div>
            <div className="kpi-strip-label">Overall Risk Status</div>
          </div>
        </div>
      </section>

      <section className="zone">
        <div className="zone-header">
          <div>
            <div className="zone-eyebrow">Exposure</div>
            <h2>Risk Heatmap & Exposure</h2>
            <p className="zone-sub">Impact versus probability with category exposure totals.</p>
          </div>
        </div>
        <div className="mandays-grid">
          <div className="card">
            <div className="card-title">Risk Heatmap (Impact x Probability)</div>
            <div className="risk-heatmap">
              <div className="risk-heatmap-corner">Impact</div>
              {probabilityLevels.map((probability) => (
                <div key={probability} className="risk-heatmap-header">
                  {probability}
                </div>
              ))}
              {impactLevels.map((impact) => (
                <div key={impact} className="risk-heatmap-row">
                  <div className="risk-heatmap-row-label">{impact}</div>
                  {probabilityLevels.map((probability) => {
                    const count = heatmapMatrix[impact][probability];
                    const level = riskLevelsByImpact(impact, probability);
                    const isSelected =
                      heatmapSelection?.impact === impact &&
                      heatmapSelection?.probability === probability;
                    return (
                      <button
                        key={`${impact}-${probability}`}
                        type="button"
                        className={`risk-heatmap-cell level-${level} ${isSelected ? "active" : ""}`.trim()}
                        onClick={() =>
                          setHeatmapSelection((prev) =>
                            prev?.impact === impact && prev?.probability === probability
                              ? null
                              : { impact, probability }
                          )
                        }
                      >
                        {count}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="heatmap-legend">
              <span>Probability -&gt;</span>
              <span className="heat-scale">
                <i className="level-1" />
                <i className="level-2" />
                <i className="level-3" />
                <i className="level-4" />
              </span>
            </div>
          </div>
          <div className="card">
            <div className="card-title">Risk Exposure by Category</div>
            {exposureByCategory.length === 0 ? (
              <div className="empty-state">No exposure data available.</div>
            ) : (
              <div className="list">
                {exposureByCategory.map((row) => (
                  <div key={row.category} className="bar-row">
                    <span className="bar-name">{row.category}</span>
                    <div className="progress-track compact">
                      <span style={{ width: `${(row.value / maxExposure) * 100}%` }} />
                    </div>
                    <span className="bar-count">{formatCurrency(row.value)}</span>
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
            <div className="zone-eyebrow">Dependency</div>
            <h2>Dependency Map & Bottleneck</h2>
            <p className="zone-sub">Identify critical dependency owners and stuck paths.</p>
          </div>
        </div>
        <div className="mandays-grid">
          <div className="card">
            <div className="card-title">Dependency Network Map</div>
            <svg className="dependency-map" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
              {networkLinks.map((link) => {
                const from = networkNodes.find((node) => node.id === link.from);
                const to = networkNodes.find((node) => node.id === link.to);
                if (!from || !to) {
                  return null;
                }
                return (
                  <line
                    key={`${link.from}-${link.to}`}
                    className={`dependency-link ${link.critical ? "critical" : ""}`}
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                  />
                );
              })}
              {networkNodes.map((node) => (
                <g key={node.id}>
                  <circle
                    className={`dependency-node ${node.id === "core" ? "core" : ""} ${
                      node.critical ? "critical" : ""
                    }`}
                    cx={node.x}
                    cy={node.y}
                    r={node.id === "core" ? 10 : 7}
                  />
                  <text className="dependency-label" x={node.x} y={node.y + 14}>
                    {node.label}
                  </text>
                </g>
              ))}
            </svg>
            <div className="table-note">Highlighted nodes indicate critical dependency owners.</div>
          </div>
          <div className="card">
            <div className="card-title">Dependency Bottleneck List</div>
            {bottleneckRows.length === 0 ? (
              <div className="empty-state">No dependency bottlenecks for selected filters.</div>
            ) : (
              <div className="dependency-list">
                {bottleneckRows.map((row) => (
                  <div key={row.owner} className="dependency-row">
                    <span className="bar-name">{row.owner}</span>
                    <div className="progress-track compact">
                      <span style={{ width: `${(row.blocked / maxBlocked) * 100}%` }} />
                    </div>
                    <span className="bar-count">{row.blocked} tasks</span>
                    <span className="bar-meta">{formatDays(row.avgDelay)}d avg delay</span>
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
            <div className="zone-eyebrow">Financial</div>
            <h2>Financial Impact Analysis</h2>
            <p className="zone-sub">Quantify cost impact, ROI sensitivity, and payback delay.</p>
          </div>
        </div>
        <div className="mandays-grid">
          <div className="card">
            <div className="card-title">Risk Impact on Cost</div>
            <div className="waterfall-chart">
              {[
                { label: "Base Cost", value: baseCost, tone: "base" },
                { label: "Risk Impact Cost", value: financialExposure, tone: "risk" },
                { label: "Expected Cost", value: baseCost + financialExposure, tone: "total" }
              ].map((step) => (
                <div key={step.label} className="waterfall-step">
                  <span className="bar-name">{step.label}</span>
                  <div className="waterfall-bar">
                    <span
                      className={`waterfall-fill ${step.tone}`}
                      style={{
                        width: `${baseCost + financialExposure > 0 ? (step.value / (baseCost + financialExposure)) * 100 : 0}%`
                      }}
                    />
                  </div>
                  <span className="bar-count">{formatCurrency(step.value)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="card-title">ROI Sensitivity Analysis</div>
            <div className="scenario-chart">
              {scenarioBars.map((scenario) => (
                <div key={scenario.label} className="scenario-row">
                  <span className="bar-name">{scenario.label}</span>
                  <div className="progress-track compact">
                    <span
                      className={`scenario-bar ${scenario.tone}`}
                      style={{
                        width: `${maxScenario > 0 ? (Math.abs(scenario.value) / maxScenario) * 100 : 0}%`
                      }}
                    />
                  </div>
                  <span className="bar-count">{formatPercent(scenario.value)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="card-title">Payback Delay Risk</div>
            <div className="payback-timeline">
              {[
                { label: "Planned Payback", value: plannedPayback, tone: "base" },
                { label: "Risk-adjusted Payback", value: riskAdjustedPayback, tone: "risk" }
              ].map((row) => (
                <div key={row.label} className="payback-row">
                  <span className="bar-name">{row.label}</span>
                  <div className="progress-track compact">
                    <span
                      className={`payback-bar ${row.tone}`}
                      style={{ width: `${plannedPayback > 0 ? (row.value / plannedPayback) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="bar-count">{formatMonths(row.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="zone">
        <div className="zone-header">
          <div>
            <div className="zone-eyebrow">Action Table</div>
            <h2>Risk & Dependency Action Table</h2>
            <p className="zone-sub">Prioritize mitigation by impact and exposure.</p>
          </div>
          {heatmapSelection ? <span className="chip warning">Heatmap: {selectionLabel}</span> : null}
        </div>
        <div className="card table-card risk-table">
          <div className="table-row table-header">
            <span>Risk / Dependency</span>
            <span>Project</span>
            <span>Owner</span>
            <button type="button" className="table-sort" onClick={() => handleSort("impact")}>
              Impact
            </button>
            <span>Probability</span>
            <button type="button" className="table-sort" onClick={() => handleSort("exposure")}>
              Exposure
            </button>
            <span>Mitigation Plan</span>
            <span>Status</span>
            <button type="button" className="table-sort" onClick={() => handleSort("dueDate")}>
              Due Date
            </button>
          </div>
          {sortedActionRows.length === 0 ? (
            <div className="table-empty">No risk items for selected filters.</div>
          ) : (
            sortedActionRows.map((row) => (
              <div key={row.id} className={`table-row ${row.isOverdue ? "overdue" : ""}`}>
                <a className="table-link" href={row.link} target="_blank" rel="noreferrer">
                  {row.name}
                </a>
                <div>
                  <div className="table-title">{row.project}</div>
                  {row.projectName && row.projectName !== row.project ? (
                    <div className="table-subtitle">{row.projectName}</div>
                  ) : null}
                </div>
                <span>{row.owner}</span>
                <span className={`pill ${row.impact.toLowerCase()}`}>
                  <span className="pill-dot" />
                  {row.impact}
                </span>
                <span className={`pill ${row.probability.toLowerCase()}`}>
                  <span className="pill-dot" />
                  {row.probability}
                </span>
                <span>{formatCurrency(row.exposure)}</span>
                <span>{row.mitigation}</span>
                <span className={`risk-status ${row.status.toLowerCase()}`}>{row.status}</span>
                <span>{row.dueDate ? formatShortDate(row.dueDate) : "N/A"}</span>
              </div>
            ))
          )}
        </div>
      </section>
    </>
  );
}

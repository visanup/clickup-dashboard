import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import Topbar from "../components/layout/Topbar";
import { useDashboardData } from "../hooks/useDashboardData";
import { useHolidayData } from "../hooks/useHolidayData";
import type { DashboardTask } from "../types/dashboard";
import type { HolidayEntry } from "../types/holiday";
import { formatDateInput, formatDays, formatShortDate } from "../utils/formatters";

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
  assigneeNames: string[];
  createdDate: number | null;
};

type TeamRow = {
  name: string;
  planned: number;
  used: number;
  capacity: number;
  utilization: number;
};

type WorkTypeRow = {
  label: string;
  value: number;
  color: string;
};

type HeatmapCell = {
  label: string;
  utilization: number;
};

type HeatmapRow = {
  name: string;
  cells: HeatmapCell[];
};

type TrendSeries = {
  label: string;
  color: string;
  values: number[];
};

type DetailRow = {
  key: string;
  assignee: string;
  project: string;
  projectName: string;
  taskCount: number;
  used: number;
  planned: number;
  variance: number;
  utilization: number;
};

type HolidayLookup = {
  global: Set<string>;
  unionByAssignee: Map<string, Set<string>>;
};

const workTypeFallback = ["AU", "AI", "AUI", "App", "Other_Service"];
const dayMs = 24 * 60 * 60 * 1000;
const timeScaleMin = 0;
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
  { value: "Custom", days: getDefaultRangeStartDays() }
];

const workTypeColors = [
  "#2f4ea2",
  "#10b981",
  "#f59e0b",
  "#64748b",
  "#e11d48"
];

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

const normalizeOption = (value: string | null | undefined) => value?.trim() || "Unknown";

const formatDateKey = (value: Date) => {
  const year = value.getFullYear();
  const month = `${value.getMonth() + 1}`.padStart(2, "0");
  const day = `${value.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const buildHolidayLookup = (holidays: HolidayEntry[]): HolidayLookup => {
  const global = new Set<string>();
  const byAssignee = new Map<string, Set<string>>();

  holidays.forEach((holiday) => {
    if (!holiday.date) {
      return;
    }
    if (holiday.scope === "all") {
      global.add(holiday.date);
      return;
    }
    if (!holiday.assigneeName) {
      return;
    }
    const assignee = normalizeAssigneeName(holiday.assigneeName);
    const set = byAssignee.get(assignee) ?? new Set<string>();
    set.add(holiday.date);
    byAssignee.set(assignee, set);
  });

  const unionByAssignee = new Map<string, Set<string>>();
  byAssignee.forEach((set, name) => {
    const union = new Set(global);
    set.forEach((date) => union.add(date));
    unionByAssignee.set(name, union);
  });

  return { global, unionByAssignee };
};

const getHolidaySetForAssignee = (lookup: HolidayLookup, name: string) =>
  lookup.unionByAssignee.get(name) ?? lookup.global;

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

const hasActiveWorkTypeFilter = (selectedWorkTypes: string[], workTypeOptions: string[]) =>
  selectedWorkTypes.length > 0 && selectedWorkTypes.length < workTypeOptions.length;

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

const getAssigneeNames = (task: DashboardTask) => {
  if (!task.assignees || task.assignees.length === 0) {
    return ["Unassigned"];
  }

  const normalized = task.assignees.map((assignee) =>
    normalizeAssigneeName(assignee.name || "Unassigned")
  );
  return normalized.length > 0 ? normalized : ["Unassigned"];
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

const countWorkdays = (startMs: number, endMs: number, holidaySet?: Set<string>) => {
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
      const dateKey = formatDateKey(cursor);
      if (holidaySet && holidaySet.has(dateKey)) {
        cursor.setDate(cursor.getDate() + 1);
        continue;
      }
      count += 1;
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return count;
};

const formatSignedDays = (value: number) => {
  const sign = value < 0 ? "-" : "";
  return `${sign}${formatDays(Math.abs(value))}`;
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

const selectAllOptions = <T extends string>(
  options: T[],
  setter: (value: T[] | ((prev: T[]) => T[])) => void
) => {
  setter((prev) => (prev.length >= options.length ? [] : [...options]));
};

const toggleSelection = <T extends string>(
  value: T,
  setter: (value: T[] | ((prev: T[]) => T[])) => void
) => {
  setter((prev) => (prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]));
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

const LineChart = ({ series, labels }: { series: TrendSeries[]; labels: string[] }) => {
  const maxValue = Math.max(
    1,
    ...series.flatMap((item) => item.values)
  );
  const points = (values: number[]) =>
    values
      .map((value, index) => {
        const x = (index / Math.max(values.length - 1, 1)) * 100;
        const y = 100 - (value / maxValue) * 100;
        return `${x},${y}`;
      })
      .join(" ");

  return (
    <div className="line-chart">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <polyline className="line-grid" points="0,20 100,20" />
        <polyline className="line-grid" points="0,50 100,50" />
        <polyline className="line-grid" points="0,80 100,80" />
        {series.map((item) => (
          <polyline
            key={item.label}
            fill="none"
            stroke={item.color}
            strokeWidth="2"
            points={points(item.values)}
          />
        ))}
      </svg>
      <div className="line-chart-labels">
        {labels.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
    </div>
  );
};

export default function Mandays() {
  const { data, error, loading } = useDashboardData();
  const { holidays } = useHolidayData();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [rangeStartDays, setRangeStartDays] = useState(getDefaultRangeStartDays);
  const [rangeEndDays, setRangeEndDays] = useState(0);
  const [timePreset, setTimePreset] = useState(defaultTimePreset);
  const [selectedWorkTypes, setSelectedWorkTypes] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<StatusLabel[]>([]);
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
      const statusCategory = normalizeStatusCategory(statusLabel);
      const assigneeNames = getAssigneeNames(task);
      const createdDate = task.createdDate ?? task.startDate ?? task.dueDate ?? null;

      return {
        ...task,
        statusLabel,
        statusCategory,
        assigneeNames,
        createdDate
      };
    });
  }, [tasks]);

  const holidayLookup = useMemo(() => buildHolidayLookup(holidays), [holidays]);

  const workTypeOptions = useMemo(() => {
    const extras = new Set<string>();
    normalizedTasks.forEach((task) => {
      const value = normalizeOption(task.workType);
      if (!workTypeFallback.includes(value)) {
        extras.add(value);
      }
    });
    return [...workTypeFallback, ...Array.from(extras).sort((a, b) => a.localeCompare(b))];
  }, [normalizedTasks]);

  const projectOptions = useMemo(() => {
    const set = new Set<string>();
    const workTypeFilterActive = hasActiveWorkTypeFilter(selectedWorkTypes, workTypeOptions);
    normalizedTasks.forEach((task) => {
      const workType = normalizeOption(task.workType);
      if (workTypeFilterActive && !selectedWorkTypes.includes(workType)) {
        return;
      }
      const projectName = normalizeOption(task.projectName ?? task.listName ?? task.projectCode);
      set.add(projectName);
    });
    return set.size > 0 ? Array.from(set).sort((a, b) => a.localeCompare(b)) : [];
  }, [normalizedTasks, selectedWorkTypes, workTypeOptions]);

  const teamOptions = useMemo(() => {
    const set = new Set<string>();
    normalizedTasks.forEach((task) => {
      task.assigneeNames.forEach((name) => set.add(name));
    });
    const options = Array.from(set).sort((a, b) => a.localeCompare(b));
    return options.length > 0 ? options : ["Unassigned"];
  }, [normalizedTasks]);

  useEffect(() => {
    if (initializedFilters.current) {
      return;
    }
    if (normalizedTasks.length === 0 && !data) {
      return;
    }
    setSelectedWorkTypes(workTypeOptions);
    setSelectedProjects(projectOptions);
    setSelectedTeams(teamOptions);
    setSelectedStatuses(statusLabels);
    initializedFilters.current = true;
  }, [data, normalizedTasks.length, workTypeOptions, projectOptions, teamOptions]);

  useEffect(() => {
    setSelectedProjects((prev) => {
      const filtered = prev.filter((project) => projectOptions.includes(project));
      return filtered.length === prev.length ? prev : filtered;
    });
  }, [projectOptions]);

  const timeBounds = useMemo(
    () => getScaleRangeBounds(rangeStartDays, rangeEndDays, new Date()),
    [rangeStartDays, rangeEndDays]
  );

  const filteredTasks = useMemo(() => {
    return normalizedTasks
      .filter((task) => {
        const workType = normalizeOption(task.workType);
        const projectName = normalizeOption(task.projectName ?? task.listName ?? task.projectCode);
        const matchesWorkType =
          selectedWorkTypes.length === 0 || selectedWorkTypes.includes(workType);
        const matchesProject =
          selectedProjects.length === 0 || selectedProjects.includes(projectName);
        const matchesTeam =
          selectedTeams.length === 0 ||
          task.assigneeNames.some((name) => selectedTeams.includes(name));
        const matchesStatus =
          selectedStatuses.length === 0 || selectedStatuses.includes(task.statusLabel);
        return matchesWorkType && matchesProject && matchesTeam && matchesStatus;
      })
      .filter((task) => matchesTaskDateRange(task, timeBounds));
  }, [
    normalizedTasks,
    selectedWorkTypes,
    selectedProjects,
    selectedTeams,
    selectedStatuses,
    timeBounds
  ]);

  const toMandayValue = (task: NormalizedTask) => {
    if (!task.timeEstimate) {
      return 0;
    }
    const hours = task.timeEstimate / (60 * 60 * 1000);
    return hours / 8;
  };

  const plannedMandays = useMemo(() => {
    return filteredTasks.reduce((sum, task) => {
      if (task.statusLabel === "CANCELLED") {
        return sum;
      }
      return sum + toMandayValue(task);
    }, 0);
  }, [filteredTasks]);

  const usedMandays = useMemo(() => {
    return filteredTasks.reduce((sum, task) => {
      if (task.statusCategory === "Not Started" || task.statusCategory === "Closed") {
        return sum;
      }
      return sum + toMandayValue(task);
    }, 0);
  }, [filteredTasks]);

  const varianceMandays = usedMandays - plannedMandays;

  const capacityByAssignee = useMemo(() => {
    const map = new Map<string, number>();
    const baseTeams = teamOptions.length > 0 ? teamOptions : ["Unassigned"];
    baseTeams.forEach((team) => {
      const holidaySet = getHolidaySetForAssignee(holidayLookup, team);
      map.set(team, countWorkdays(timeBounds.start, timeBounds.end, holidaySet));
    });
    return map;
  }, [teamOptions, timeBounds, holidayLookup]);

  const totalCapacity = useMemo(() => {
    const teams = selectedTeams.length > 0 ? selectedTeams : teamOptions;
    if (teams.length === 0) {
      return 0;
    }
    return teams.reduce((sum, team) => sum + (capacityByAssignee.get(team) ?? 0), 0);
  }, [selectedTeams, teamOptions, capacityByAssignee]);

  const utilization = totalCapacity > 0 ? usedMandays / totalCapacity : 0;

  const teamRows = useMemo<TeamRow[]>(() => {
    const teams = selectedTeams.length > 0 ? selectedTeams : teamOptions;
    return teams.map((team) => {
      const teamTasks = filteredTasks.filter((task) => task.assigneeNames.includes(team));
      const planned = teamTasks.reduce((sum, task) => {
        if (task.statusLabel === "CANCELLED") {
          return sum;
        }
        return sum + toMandayValue(task);
      }, 0);
      const used = teamTasks.reduce((sum, task) => {
        if (task.statusCategory === "Not Started" || task.statusCategory === "Closed") {
          return sum;
        }
        return sum + toMandayValue(task);
      }, 0);
      const capacity = capacityByAssignee.get(team) ?? 0;
      const utilizationValue = capacity > 0 ? used / capacity : 0;
      return { name: team, planned, used, capacity, utilization: utilizationValue };
    });
  }, [filteredTasks, selectedTeams, teamOptions, capacityByAssignee]);

  const workTypeBreakdown = useMemo<WorkTypeRow[]>(() => {
    const totals = new Map<string, number>();
    filteredTasks.forEach((task) => {
      const workType = normalizeOption(task.workType);
      const value = toMandayValue(task);
      totals.set(workType, (totals.get(workType) ?? 0) + value);
    });
    const sorted = Array.from(totals.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([label, value], index) => ({
        label,
        value,
        color: workTypeColors[index % workTypeColors.length]
      }));
    return sorted;
  }, [filteredTasks]);

  const donutTotal = workTypeBreakdown.reduce((sum, item) => sum + item.value, 0);
  const donutGradient = workTypeBreakdown.reduce((acc, item, index) => {
    const start = acc.total;
    const slice = donutTotal > 0 ? (item.value / donutTotal) * 100 : 0;
    const end = start + slice;
    acc.stops.push(`${item.color} ${start}% ${end}%`);
    acc.total = end;
    return acc;
  }, { stops: [] as string[], total: 0 });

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
    setTimePreset(defaultTimePreset);
  };

  const handleEndRange = (value: number) => {
    const next = clampScaleValue(value);
    setRangeEndDays(Math.min(next, rangeStartDays));
    setTimePreset(defaultTimePreset);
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
    setSelectedWorkTypes(workTypeOptions);
    setSelectedProjects(projectOptions);
    setSelectedTeams(teamOptions);
    setSelectedStatuses(statusLabels);
  };

  const displayTimeBounds = useMemo(() => {
    const minRangeMs = 30 * dayMs;
    const end = timeBounds.end;
    const start = Math.min(timeBounds.start, end - minRangeMs);
    return { start, end };
  }, [timeBounds]);

  const buildPeriods = (count: number, bounds = timeBounds) => {
    const rangeMs = Math.max(bounds.end - bounds.start, dayMs);
    const step = rangeMs / count;
    return Array.from({ length: count }, (_, index) => {
      const start = bounds.start + index * step;
      const end = index === count - 1 ? bounds.end : start + step - 1;
      return {
        label: formatShortDate(start),
        start,
        end
      };
    });
  };

  const heatmapPeriods = useMemo(() => buildPeriods(4, displayTimeBounds), [displayTimeBounds]);
  const trendPeriods = useMemo(() => buildPeriods(6, displayTimeBounds), [displayTimeBounds]);

  const heatmapRows = useMemo<HeatmapRow[]>(() => {
    return teamRows.map((team) => {
      const cells = heatmapPeriods.map((period) => {
        const periodTasks = filteredTasks.filter(
          (task) =>
            task.assigneeNames.includes(team.name) &&
            matchesTaskDateRange(task, { start: period.start, end: period.end })
        );
        const used = periodTasks.reduce((sum, task) => {
          if (task.statusCategory === "Not Started" || task.statusCategory === "Closed") {
            return sum;
          }
          return sum + toMandayValue(task);
        }, 0);
        const holidaySet = getHolidaySetForAssignee(holidayLookup, team.name);
        const capacity = countWorkdays(period.start, period.end, holidaySet) || 1;
        const utilizationValue = used / capacity;
        return { label: period.label, utilization: utilizationValue };
      });
      return { name: team.name, cells };
    });
  }, [teamRows, heatmapPeriods, filteredTasks, holidayLookup]);

  const trendSeries = useMemo(() => {
    const planned = trendPeriods.map((period) => {
      return filteredTasks.reduce((sum, task) => {
        if (!matchesTaskDateRange(task, period)) {
          return sum;
        }
        if (task.statusLabel === "CANCELLED") {
          return sum;
        }
        return sum + toMandayValue(task);
      }, 0);
    });
    const used = trendPeriods.map((period) => {
      return filteredTasks.reduce((sum, task) => {
        if (!matchesTaskDateRange(task, period)) {
          return sum;
        }
        if (task.statusCategory === "Not Started" || task.statusCategory === "Closed") {
          return sum;
        }
        return sum + toMandayValue(task);
      }, 0);
    });

    const backlog = Math.max(plannedMandays - usedMandays, 0);
    const projected = used.map((value, index) => value + (backlog / used.length) * (index + 1));

    return {
      planned,
      used,
      projected
    };
  }, [trendPeriods, filteredTasks, plannedMandays, usedMandays]);

  const detailRows = useMemo<DetailRow[]>(() => {
    const map = new Map<string, DetailRow>();

    filteredTasks.forEach((task) => {
      const project = normalizeOption(task.projectCode ?? task.listName ?? task.projectName);
      const projectName = normalizeOption(task.projectName ?? task.listName ?? task.projectCode);
      task.assigneeNames.forEach((assignee) => {
        const key = `${assignee}::${project}::${projectName}`;
        const existing = map.get(key) ?? {
          key,
          assignee,
          project,
          projectName,
          taskCount: 0,
          used: 0,
          planned: 0,
          variance: 0,
          utilization: 0
        };
        const mandays = toMandayValue(task);
        const planned = task.statusLabel === "CANCELLED" ? 0 : mandays;
        const used =
          task.statusCategory === "Not Started" || task.statusCategory === "Closed"
            ? 0
            : mandays;
        existing.taskCount += 1;
        existing.planned += planned;
        existing.used += used;
        map.set(key, existing);
      });
    });

    const rows = Array.from(map.values()).map((row) => {
      const variance = row.used - row.planned;
      const capacity = capacityByAssignee.get(row.assignee) ?? 0;
      const utilizationValue = capacity > 0 ? row.used / capacity : 0;
      return { ...row, variance, utilization: utilizationValue };
    });

    return rows.sort((a, b) => b.utilization - a.utilization);
  }, [filteredTasks, capacityByAssignee]);

  const handleExport = () => {
    const headers = [
      "Assignee",
      "Project Code",
      "Project Name",
      "Task Count",
      "Mandays Used",
      "Planned Mandays",
      "Variance",
      "Utilization"
    ];
    const rows = detailRows.map((row) => [
      row.assignee,
      row.project,
      row.projectName,
      row.taskCount,
      formatDays(row.used),
      formatDays(row.planned),
      formatSignedDays(row.variance),
      `${Math.round(row.utilization * 100)}%`
    ]);
    const csv = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "mandays_detail.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const workTypeSummary = useMemo(
    () => summarizeSelection(selectedWorkTypes, workTypeOptions, "All Work Types"),
    [selectedWorkTypes, workTypeOptions]
  );
  const projectSummary = useMemo(
    () => summarizeSelection(selectedProjects, projectOptions, "All Project Names"),
    [selectedProjects, projectOptions]
  );
  const statusSummary = useMemo(
    () => summarizeSelection(selectedStatuses, statusLabels, "All Statuses"),
    [selectedStatuses]
  );
  const teamSummary = useMemo(
    () => summarizeSelection(selectedTeams, teamOptions, "All Teams"),
    [selectedTeams, teamOptions]
  );

  return (
    <>
      <Topbar
        title="Mandays & Capacity"
        description="Capacity, utilization, and manday planning across teams and projects."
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
        <div className="global-filter-bar execution">
          <div className="filter-row primary execution">
            <div className="filter-group">
              <div className="filter-label">Date Range</div>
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
            <div className="filter-group">
              <div className="filter-label">Scope</div>
              <div className="filter-stack">
                <div className="filter-subgroup">
                  <div className="filter-sublabel">Work Type</div>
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
                        onClick={() => selectAllOptions(workTypeOptions, setSelectedWorkTypes)}
                      >
                        Select All
                      </button>
                    </div>
                    <div className="dropdown-list">
                      {workTypeOptions.map((workType) => (
                        <label key={workType} className="dropdown-option">
                          <input
                            type="checkbox"
                            checked={selectedWorkTypes.includes(workType)}
                            onChange={() => toggleSelection(workType, setSelectedWorkTypes)}
                          />
                          <span className="option-label">{workType}</span>
                        </label>
                      ))}
                    </div>
                  </FilterDropdown>
                </div>
                <div className="filter-subgroup">
                  <div className="filter-sublabel">Project Name</div>
                  <FilterDropdown
                    id="project"
                    label="Project Name"
                    summary={projectSummary}
                    openId={openDropdown}
                    onToggle={toggleDropdown}
                  >
                    <div className="dropdown-actions">
                      <button
                        type="button"
                        className="dropdown-action"
                        onClick={() => selectAllOptions(projectOptions, setSelectedProjects)}
                      >
                        Select All
                      </button>
                    </div>
                    <div className="dropdown-list">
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
            </div>
            <div className="filter-group">
              <div className="filter-label">Team / Squad</div>
              <div className="dropdown-row">
                <FilterDropdown
                  id="team"
                  label="Team"
                  summary={teamSummary}
                  openId={openDropdown}
                  onToggle={toggleDropdown}
                >
                  <div className="dropdown-actions">
                    <button
                      type="button"
                      className="dropdown-action"
                      onClick={() => selectAllOptions(teamOptions, setSelectedTeams)}
                    >
                      Select All
                    </button>
                  </div>
                  <div className="dropdown-list">
                    {teamOptions.map((team) => (
                      <label key={team} className="dropdown-option">
                        <input
                          type="checkbox"
                          checked={selectedTeams.includes(team)}
                          onChange={() => toggleSelection(team, setSelectedTeams)}
                        />
                        <span className="option-label">{team}</span>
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
                      onClick={() => selectAllOptions(statusLabels, setSelectedStatuses)}
                    >
                      Select All
                    </button>
                  </div>
                  <div className="dropdown-list">
                    {statusLabels.map((status) => (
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
        <div className="card kpi-strip-card">
          <div className="kpi-strip-icon">👥</div>
          <div>
            <div className="kpi-strip-value">{formatDays(usedMandays)}</div>
            <div className="kpi-strip-label">Total Mandays Used</div>
          </div>
        </div>
        <div className="card kpi-strip-card">
          <div className="kpi-strip-icon">📅</div>
          <div>
            <div className="kpi-strip-value">{formatDays(plannedMandays)}</div>
            <div className="kpi-strip-label">Planned Mandays</div>
          </div>
        </div>
        <div
          className={`card kpi-strip-card ${varianceMandays > 0 ? "kpi-variance-high" : "kpi-variance-low"}`}
        >
          <div className="kpi-strip-icon">⚠️</div>
          <div>
            <div className="kpi-strip-value">{formatDays(Math.abs(varianceMandays))}</div>
            <div className="kpi-strip-label">Variance</div>
          </div>
        </div>
        <div className="card kpi-strip-card">
          <div className="kpi-strip-icon">🧑‍💻</div>
          <div>
            <div className="kpi-strip-value">{Math.round(utilization * 100)}%</div>
            <div className="kpi-strip-label">Team Capacity</div>
          </div>
        </div>
      </section>

      <section className="zone">
        <div className="zone-header">
          <div>
            <div className="zone-eyebrow">Big Picture</div>
            <h2>Team Capacity & Utilization</h2>
            <p className="zone-sub">Compare planned vs actual mandays by team and work type.</p>
          </div>
        </div>
        <div className="mandays-grid">
          <div className="card">
            <div className="card-title">Capacity Utilization by Team</div>
            {teamRows.length === 0 ? (
              <div className="empty-state">No team data for selected filters.</div>
            ) : (
              <div className="team-capacity-list">
                {teamRows.map((team) => {
                  const plannedRatio = team.capacity > 0 ? team.planned / team.capacity : 0;
                  const usedRatio = team.capacity > 0 ? team.used / team.capacity : 0;
                  return (
                    <div key={team.name} className="team-capacity-row">
                      <div className="team-capacity-meta">
                        <span className="team-name">{team.name}</span>
                        <span className="team-utilization">
                          {Math.round(team.utilization * 100)}%
                        </span>
                      </div>
                      <div className="team-capacity-track">
                        <span
                          className="team-capacity-plan"
                          style={{ width: `${Math.min(plannedRatio * 100, 100)}%` }}
                        />
                        <span
                          className="team-capacity-used"
                          style={{ width: `${Math.min(usedRatio * 100, 100)}%` }}
                        />
                      </div>
                      <div className="team-capacity-values">
                        <span>{formatDays(team.used)} used</span>
                        <span>{formatDays(team.planned)} planned</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-title">Mandays by Work Type</div>
            {workTypeBreakdown.length === 0 ? (
              <div className="empty-state">No work type data available.</div>
            ) : (
              <div className="worktype-donut">
                <div
                  className="donut-ring"
                  style={{ background: `conic-gradient(${donutGradient.stops.join(",")})` }}
                />
                <div className="donut-legend">
                  {workTypeBreakdown.map((item) => (
                    <div key={item.label} className="donut-legend-item">
                      <span className="legend-dot" style={{ background: item.color }} />
                      <span>{item.label}</span>
                      <span className="donut-value">{formatDays(item.value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="zone">
        <div className="zone-header">
          <div>
            <div className="zone-eyebrow">Individual</div>
            <h2>Individual Manday Analysis</h2>
            <p className="zone-sub">Spot overloads and utilization patterns by assignee.</p>
          </div>
        </div>
        <div className="mandays-grid">
          <div className="card">
            <div className="card-title">Manday by Assignee</div>
            {teamRows.length === 0 ? (
              <div className="empty-state">No assignee data available.</div>
            ) : (
              <div className="hbar-list">
                {teamRows.map((row) => {
                  const capacity = Math.max(row.capacity, 1);
                  return (
                    <div key={row.name} className="hbar-row">
                      <span className="hbar-label">{row.name}</span>
                      <div className="hbar-track">
                        <span
                          className="hbar-fill"
                          style={{ width: `${Math.min((row.used / capacity) * 100, 100)}%` }}
                        />
                        <span
                          className="hbar-benchmark"
                          style={{ left: "100%" }}
                        />
                      </div>
                      <span className="hbar-value">{formatDays(row.used)}d</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-title">Individual Utilization Heatmap</div>
            <div className="heatmap-table">
              <div className="heatmap-header">
                <span>Assignee</span>
                {heatmapPeriods.map((period) => (
                  <span key={period.label}>{period.label}</span>
                ))}
              </div>
              {heatmapRows.map((row) => (
                <div key={row.name} className="heatmap-row">
                  <span className="heatmap-name">{row.name}</span>
                  {row.cells.map((cell) => {
                    const level = cell.utilization > 0.85 ? "high" : cell.utilization > 0.6 ? "mid" : "low";
                    return (
                      <span
                        key={`${row.name}-${cell.label}`}
                        className={`heatmap-cell ${level}`}
                        title={`${Math.round(cell.utilization * 100)}%`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="zone">
        <div className="zone-header">
          <div>
            <div className="zone-eyebrow">Forecast</div>
            <h2>Manday Trend & Forecast</h2>
            <p className="zone-sub">Visualize planned vs actual usage and projected load.</p>
          </div>
        </div>
        <div className="mandays-grid">
          <div className="card trend-panel span-2">
            <div className="card-title">Manday Trend & Forecast</div>
            <LineChart
              labels={trendPeriods.map((period) => period.label)}
              series={[
                { label: "Actual", color: "#10b981", values: trendSeries.used },
                { label: "Projected", color: "#f59e0b", values: trendSeries.projected }
              ]}
            />
            <div className="trend-legend">
              <span><i className="legend-dot" style={{ background: "#10b981" }} /> Actual</span>
              <span><i className="legend-dot" style={{ background: "#f59e0b" }} /> Projected</span>
            </div>
          </div>
        </div>
      </section>

      <section className="zone">
        <div className="zone-header">
          <div>
            <div className="zone-eyebrow">PM Mode</div>
            <h2>Manday Detail Table</h2>
            <p className="zone-sub">Sort, drill, and export to drive capacity decisions.</p>
          </div>
          <button type="button" className="filter-reset" onClick={handleExport}>
            Export CSV
          </button>
        </div>
        <div className="card table-card manday-detail-table">
          <div className="table-row table-header">
            <span>Assignee</span>
            <span>Project</span>
            <span>Task Count</span>
            <span>Mandays Used</span>
            <span>Planned Mandays</span>
            <span>Variance</span>
            <span>Utilization</span>
          </div>
          {detailRows.length === 0 ? (
            <div className="table-empty">No detail data available.</div>
          ) : (
            detailRows.map((row) => (
              <div key={row.key} className="table-row">
                <span className="table-title">{row.assignee}</span>
                <div>
                  <div className="table-title">{row.project}</div>
                  {row.projectName && row.projectName !== row.project ? (
                    <div className="table-subtitle">{row.projectName}</div>
                  ) : null}
                </div>
                <span>{row.taskCount}</span>
                <span>{formatDays(row.used)}</span>
                <span>{formatDays(row.planned)}</span>
                <span className={row.variance > 0 ? "variance-high" : "variance-low"}>
                  {formatSignedDays(row.variance)}
                </span>
                <span>{Math.round(row.utilization * 100)}%</span>
              </div>
            ))
          )}
        </div>
      </section>
    </>
  );
}

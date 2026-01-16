import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import Topbar from "../components/layout/Topbar";
import { useDashboardData } from "../hooks/useDashboardData";
import type { DashboardTask } from "../types/dashboard";
import { formatDateInput, formatShortDate } from "../utils/formatters";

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
  createdDate: number | null;
};

type ProjectSummary = {
  id: string;
  name: string;
  projectName: string;
  business: string;
  workType: string;
  status: "Active" | "Complete";
  investment: number;
  returnValue: number;
  roi: number;
  paybackMonths: number;
  impact: "High" | "Medium" | "Low";
  decision: "GO" | "HOLD" | "STOP";
};

type TrendSeries = {
  label: string;
  color: string;
  values: number[];
};

type CostBreakdownItem = {
  label: string;
  value: number;
  color: string;
};

type EfficiencyMetric = {
  label: string;
  value: string;
};

type SortKey = "roi" | "payback" | "investment" | "return";

type DetailRow = {
  key: string;
  name: string;
  projectName: string;
  investment: number;
  returnValue: number;
  roi: number;
  paybackMonths: number;
  impact: "High" | "Medium" | "Low";
  decision: "GO" | "HOLD" | "STOP";
};

const workTypeFallback = ["AU", "AI", "AUI", "App", "Other_Service"];
const dayMs = 24 * 60 * 60 * 1000;
const timeScaleMin = 0;
const timeScaleMax = 365;

const costPerManday = 1000;
const baseReturnMultiplier = 0.6;
const completionReturnMultiplier = 0.9;

const breakdownColors = ["#2f4ea2", "#10b981", "#f59e0b", "#64748b"];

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

const normalizeOption = (value: string | null | undefined) => value?.trim() || "Unknown";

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
    currency: "USD",
    maximumFractionDigits: 0
  }).format(value);
};

const formatPercent = (value: number) => {
  return `${Math.round(value * 100)}%`;
};

const formatMonths = (value: number) => {
  if (!Number.isFinite(value) || value <= 0) {
    return "—";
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
        <span className="dropdown-caret">▾</span>
      </button>
      <div className={`dropdown-panel ${panelClassName ?? ""}`.trim()}>{children}</div>
    </div>
  );
};

const LineChart = ({ series, labels }: { series: TrendSeries[]; labels: string[] }) => {
  const maxValue = Math.max(1, ...series.flatMap((item) => item.values));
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

export default function CostROI() {
  const { data, error, loading } = useDashboardData();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [rangeStartDays, setRangeStartDays] = useState(30);
  const [rangeEndDays, setRangeEndDays] = useState(0);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedBusinesses, setSelectedBusinesses] = useState<string[]>([]);
  const [selectedWorkTypes, setSelectedWorkTypes] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [tableSort, setTableSort] = useState<{ key: SortKey; direction: "asc" | "desc" }>(
    { key: "roi", direction: "desc" }
  );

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
      const createdDate = task.createdDate ?? task.startDate ?? task.dueDate ?? null;

      return {
        ...task,
        statusLabel,
        statusCategory,
        createdDate
      };
    });
  }, [tasks]);

  const projectOptions = useMemo(() => {
    const set = new Set<string>();
    normalizedTasks.forEach((task) => {
      const project = normalizeOption(task.projectCode ?? task.listName ?? task.projectName);
      set.add(project);
    });
    return set.size > 0 ? Array.from(set).sort((a, b) => a.localeCompare(b)) : [];
  }, [normalizedTasks]);

  const businessOptions = useMemo(() => {
    const set = new Set<string>();
    normalizedTasks.forEach((task) => {
      set.add(normalizeOption(task.businessName));
    });
    return set.size > 0 ? Array.from(set).sort((a, b) => a.localeCompare(b)) : [];
  }, [normalizedTasks]);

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

  const statusOptions = ["Active", "Complete"];

  useEffect(() => {
    if (initializedFilters.current) {
      return;
    }
    if (!data && normalizedTasks.length === 0) {
      return;
    }
    setSelectedProjects(projectOptions);
    setSelectedBusinesses(businessOptions);
    setSelectedWorkTypes(workTypeOptions);
    setSelectedStatuses(statusOptions);
    initializedFilters.current = true;
  }, [data, normalizedTasks.length, projectOptions, businessOptions, workTypeOptions]);

  const timeBounds = useMemo(
    () => getScaleRangeBounds(rangeStartDays, rangeEndDays, new Date()),
    [rangeStartDays, rangeEndDays]
  );

  const filteredTasks = useMemo(() => {
    return normalizedTasks
      .filter((task) => {
        const project = normalizeOption(task.projectCode ?? task.listName ?? task.projectName);
        const business = normalizeOption(task.businessName);
        const workType = normalizeOption(task.workType);
        const matchesProject =
          selectedProjects.length === 0 || selectedProjects.includes(project);
        const matchesBusiness =
          selectedBusinesses.length === 0 || selectedBusinesses.includes(business);
        const matchesWorkType =
          selectedWorkTypes.length === 0 || selectedWorkTypes.includes(workType);
        return matchesProject && matchesBusiness && matchesWorkType;
      })
      .filter((task) => matchesDateRange(task.createdDate, timeBounds));
  }, [normalizedTasks, selectedProjects, selectedBusinesses, selectedWorkTypes, timeBounds]);

  const toMandays = (task: NormalizedTask) => {
    if (!task.timeEstimate) {
      return 0;
    }
    return task.timeEstimate / (60 * 60 * 1000) / 8;
  };

  const projectSummaries = useMemo<ProjectSummary[]>(() => {
    const projectMap = new Map<string, NormalizedTask[]>();

    filteredTasks.forEach((task) => {
      const project = normalizeOption(task.projectCode ?? task.listName ?? task.projectName);
      const list = projectMap.get(project) ?? [];
      list.push(task);
      projectMap.set(project, list);
    });

    return Array.from(projectMap.entries()).map(([project, projectTasks]) => {
      const projectName = normalizeOption(
        projectTasks[0]?.projectName ?? projectTasks[0]?.listName ?? project
      );
      const workType = normalizeOption(projectTasks[0]?.workType);
      const business = normalizeOption(projectTasks[0]?.businessName);
      const total = projectTasks.length;
      const completed = projectTasks.filter((task) => task.statusLabel === "COMPLETE").length;
      const completionRate = total > 0 ? completed / total : 0;
      const status = completionRate >= 0.85 ? "Complete" : "Active";
      const totalMandays = projectTasks.reduce((sum, task) => sum + toMandays(task), 0);
      const investment = totalMandays * costPerManday;
      const returnValue =
        investment * (baseReturnMultiplier + completionReturnMultiplier * completionRate);
      const roi = investment > 0 ? (returnValue - investment) / investment : 0;
      const paybackMonths = returnValue > 0 ? (investment * 12) / returnValue : 0;
      const impact =
        workType === "AI" || workType === "AUI" ? "High" : workType === "AU" ? "Medium" : "Low";
      const decision = roi > 0.3 && paybackMonths <= 12 ? "GO" : roi > 0 ? "HOLD" : "STOP";

      return {
        id: project,
        name: project,
        projectName,
        business,
        workType,
        status,
        investment,
        returnValue,
        roi,
        paybackMonths,
        impact,
        decision
      };
    });
  }, [filteredTasks]);

  const visibleProjects = useMemo(() => {
    if (selectedStatuses.length === 0) {
      return projectSummaries;
    }
    return projectSummaries.filter((project) => selectedStatuses.includes(project.status));
  }, [projectSummaries, selectedStatuses]);

  const totalInvestment = visibleProjects.reduce((sum, project) => sum + project.investment, 0);
  const totalReturn = visibleProjects.reduce((sum, project) => sum + project.returnValue, 0);
  const totalRoi = totalInvestment > 0 ? (totalReturn - totalInvestment) / totalInvestment : 0;
  const averagePayback =
    visibleProjects.length > 0
      ? visibleProjects.reduce((sum, project) => sum + project.paybackMonths, 0) /
        visibleProjects.length
      : 0;

  const portfolioStatus =
    totalRoi > 0.3 && averagePayback <= 12
      ? "Healthy"
      : totalRoi > 0
        ? "Watch"
        : "Stop";

  const statusTone =
    portfolioStatus === "Healthy"
      ? "status-healthy"
      : portfolioStatus === "Watch"
        ? "status-watch"
        : "status-stop";

  const projectBarRows = useMemo(() => {
    return [...visibleProjects]
      .sort((a, b) => b.returnValue - a.returnValue)
      .slice(0, 8);
  }, [visibleProjects]);

  const maxInvestment = Math.max(...visibleProjects.map((project) => project.investment), 1);
  const maxReturn = Math.max(...visibleProjects.map((project) => project.returnValue), 1);

  const buildPeriods = (count: number) => {
    const rangeMs = Math.max(timeBounds.end - timeBounds.start, dayMs);
    const step = rangeMs / count;
    return Array.from({ length: count }, (_, index) => {
      const start = timeBounds.start + index * step;
      const end = index === count - 1 ? timeBounds.end : start + step - 1;
      return {
        label: formatShortDate(start),
        start,
        end
      };
    });
  };

  const trendPeriods = useMemo(() => buildPeriods(6), [timeBounds]);

  const trendSeries = useMemo(() => {
    const investmentSeries = trendPeriods.map((period) => {
      return filteredTasks.reduce((sum, task) => {
        if (!matchesDateRange(task.createdDate, period)) {
          return sum;
        }
        return sum + toMandays(task) * costPerManday;
      }, 0);
    });
    const returnSeries = trendPeriods.map((period) => {
      return filteredTasks.reduce((sum, task) => {
        if (!matchesDateRange(task.createdDate, period)) {
          return sum;
        }
        const completion = task.statusLabel === "COMPLETE" ? 1 : 0.4;
        const investment = toMandays(task) * costPerManday;
        return sum + investment * (baseReturnMultiplier + completionReturnMultiplier * completion);
      }, 0);
    });

    const cumulativeInvestment = investmentSeries.reduce<number[]>((acc, value, index) => {
      acc.push((acc[index - 1] ?? 0) + value);
      return acc;
    }, []);
    const cumulativeReturn = returnSeries.reduce<number[]>((acc, value, index) => {
      acc.push((acc[index - 1] ?? 0) + value);
      return acc;
    }, []);

    return {
      cumulativeInvestment,
      cumulativeReturn
    };
  }, [trendPeriods, filteredTasks]);

  const roiMatrix = useMemo(() => {
    const roiMax = Math.max(...visibleProjects.map((project) => project.roi), 0.6);
    const roiMin = Math.min(...visibleProjects.map((project) => project.roi), -0.2);
    const clamp = (value: number) => Math.max(roiMin, Math.min(roiMax, value));
    return visibleProjects.map((project) => {
      const x = maxInvestment > 0 ? (project.investment / maxInvestment) * 100 : 0;
      const roi = clamp(project.roi);
      const y = roiMax - roiMin !== 0 ? ((roiMax - roi) / (roiMax - roiMin)) * 100 : 50;
      const size = maxReturn > 0 ? 18 + (project.returnValue / maxReturn) * 22 : 18;
      const tone =
        project.decision === "GO"
          ? "dot-go"
          : project.decision === "HOLD"
            ? "dot-hold"
            : "dot-stop";
      return { ...project, x, y, size, tone };
    });
  }, [visibleProjects, maxInvestment, maxReturn]);

  const paybackRows = useMemo(() => {
    return [...visibleProjects]
      .sort((a, b) => b.paybackMonths - a.paybackMonths)
      .slice(0, 8);
  }, [visibleProjects]);

  const costBreakdown = useMemo<CostBreakdownItem[]>(() => {
    const categories = [
      { label: "Manpower", ratio: 0.55 },
      { label: "Infrastructure", ratio: 0.2 },
      { label: "Software / License", ratio: 0.15 },
      { label: "Vendor", ratio: 0.1 }
    ];

    return categories.map((item, index) => ({
      label: item.label,
      value: totalInvestment * item.ratio,
      color: breakdownColors[index % breakdownColors.length]
    }));
  }, [totalInvestment]);

  const efficiencyMetrics = useMemo<EfficiencyMetric[]>(() => {
    const totalMandays = filteredTasks.reduce((sum, task) => sum + toMandays(task), 0) || 1;
    const automationCount = filteredTasks.filter((task) => {
      const workType = normalizeOption(task.workType);
      return workType === "AU" || workType === "AUI";
    }).length;
    const projectCount = visibleProjects.length || 1;

    return [
      {
        label: "Cost per Manday",
        value: formatCurrency(totalInvestment / totalMandays)
      },
      {
        label: "Cost per Automation",
        value: formatCurrency(totalInvestment / Math.max(automationCount, 1))
      },
      {
        label: "Cost per Use Case",
        value: formatCurrency(totalInvestment / projectCount)
      }
    ];
  }, [filteredTasks, totalInvestment, visibleProjects.length]);

  const detailRows = useMemo<DetailRow[]>(() => {
    return visibleProjects.map((project) => ({
      key: project.id,
      name: project.name,
      projectName: project.projectName,
      investment: project.investment,
      returnValue: project.returnValue,
      roi: project.roi,
      paybackMonths: project.paybackMonths,
      impact: project.impact,
      decision: project.decision
    }));
  }, [visibleProjects]);

  const sortedDetailRows = useMemo(() => {
    const sorted = [...detailRows];
    const direction = tableSort.direction === "asc" ? 1 : -1;
    sorted.sort((a, b) => {
      switch (tableSort.key) {
        case "investment":
          return (a.investment - b.investment) * direction;
        case "return":
          return (a.returnValue - b.returnValue) * direction;
        case "payback":
          return (a.paybackMonths - b.paybackMonths) * direction;
        case "roi":
        default:
          return (a.roi - b.roi) * direction;
      }
    });
    return sorted;
  }, [detailRows, tableSort]);

  const handleSort = (key: SortKey) => {
    setTableSort((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "desc" ? "asc" : "desc"
    }));
  };

  const handleResetFilters = () => {
    setRangeStartDays(30);
    setRangeEndDays(0);
    setSelectedProjects(projectOptions);
    setSelectedBusinesses(businessOptions);
    setSelectedWorkTypes(workTypeOptions);
    setSelectedStatuses(statusOptions);
  };

  const handleExport = () => {
    const headers = [
      "Project Code",
      "Project Name",
      "Investment",
      "Return",
      "ROI",
      "Payback",
      "Strategic Impact",
      "Decision"
    ];
    const rows = sortedDetailRows.map((row) => [
      row.name,
      row.projectName,
      formatCurrency(row.investment),
      formatCurrency(row.returnValue),
      formatPercent(row.roi),
      formatMonths(row.paybackMonths),
      row.impact,
      row.decision
    ]);
    const csv = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "cost_roi_projects.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const timeSummary = useMemo(() => {
    const startLabel = formatShortDate(timeBounds.start);
    const endLabel = rangeEndDays === 0 ? "Today" : formatShortDate(timeBounds.end);
    return `${startLabel} - ${endLabel}`;
  }, [timeBounds, rangeEndDays]);

  const fromDateValue = useMemo(() => formatDateInput(timeBounds.start), [timeBounds.start]);
  const toDateValue = useMemo(() => formatDateInput(timeBounds.end), [timeBounds.end]);

  const projectSummary = useMemo(
    () => summarizeSelection(selectedProjects, projectOptions, "All Projects"),
    [selectedProjects, projectOptions]
  );
  const businessSummary = useMemo(
    () => summarizeSelection(selectedBusinesses, businessOptions, "All Business Units"),
    [selectedBusinesses, businessOptions]
  );
  const workTypeSummary = useMemo(
    () => summarizeSelection(selectedWorkTypes, workTypeOptions, "All Work Types"),
    [selectedWorkTypes, workTypeOptions]
  );
  const statusSummary = useMemo(
    () => summarizeSelection(selectedStatuses, statusOptions, "All Statuses"),
    [selectedStatuses, statusOptions]
  );

  return (
    <>
      <Topbar
        title="Cost & ROI"
        description="Strategic investment board covering cost, returns, and payback readiness."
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
                            setRangeStartDays(clampScaleValue(toDaysAgo(event.target.value)))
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
                    <div className="range-note">
                      {rangeStartDays} days ago — {rangeEndDays} days ago
                    </div>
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
            <div className="filter-group">
              <div className="filter-label">Business Unit</div>
              <div className="dropdown-row">
                <FilterDropdown
                  id="business"
                  label="Business Unit"
                  summary={businessSummary}
                  openId={openDropdown}
                  onToggle={toggleDropdown}
                >
                  <div className="dropdown-actions">
                    <button
                      type="button"
                      className="dropdown-action"
                      onClick={() => selectAllOptions(businessOptions, setSelectedBusinesses)}
                    >
                      Select All
                    </button>
                  </div>
                  <div className="dropdown-list">
                    {businessOptions.map((business) => (
                      <label key={business} className="dropdown-option">
                        <input
                          type="checkbox"
                          checked={selectedBusinesses.includes(business)}
                          onChange={() => toggleSelection(business, setSelectedBusinesses)}
                        />
                        <span className="option-label">{business}</span>
                      </label>
                    ))}
                  </div>
                </FilterDropdown>
              </div>
            </div>
            <div className="filter-group">
              <div className="filter-label">Work Type</div>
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
            </div>
            <div className="filter-group">
              <div className="filter-label">Project Status</div>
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
                      onClick={() => selectAllOptions(statusOptions, setSelectedStatuses)}
                    >
                      Select All
                    </button>
                  </div>
                  <div className="dropdown-list">
                    {statusOptions.map((status) => (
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
          <div className="kpi-strip-icon">💸</div>
          <div>
            <div className="kpi-strip-value">{formatCurrency(totalInvestment)}</div>
            <div className="kpi-strip-label">Total Investment</div>
          </div>
        </div>
        <div className="card kpi-strip-card">
          <div className="kpi-strip-icon">📈</div>
          <div>
            <div className="kpi-strip-value">{formatCurrency(totalReturn)}</div>
            <div className="kpi-strip-label">Total Return</div>
          </div>
        </div>
        <div className={`card kpi-strip-card ${totalRoi >= 0 ? "roi-positive" : "roi-negative"}`}>
          <div className="kpi-strip-icon">🔁</div>
          <div>
            <div className="kpi-strip-value">{formatPercent(totalRoi)}</div>
            <div className="kpi-strip-label">ROI (%)</div>
          </div>
        </div>
        <div className={`card kpi-strip-card ${averagePayback <= 12 ? "roi-positive" : "roi-negative"}`}>
          <div className="kpi-strip-icon">⏳</div>
          <div>
            <div className="kpi-strip-value">{formatMonths(averagePayback)}</div>
            <div className="kpi-strip-label">Payback Period</div>
          </div>
        </div>
        <div className="card kpi-strip-card">
          <div className="kpi-strip-icon">🚦</div>
          <div>
            <div className={`kpi-strip-value badge ${statusTone}`}>{portfolioStatus}</div>
            <div className="kpi-strip-label">Project Status</div>
          </div>
        </div>
      </section>

      <section className="zone">
        <div className="zone-header">
          <div>
            <div className="zone-eyebrow">Overview</div>
            <h2>Project Investment & Return Overview</h2>
            <p className="zone-sub">Compare investment vs return and the cumulative payback curve.</p>
          </div>
        </div>
        <div className="mandays-grid">
          <div className="card">
            <div className="card-title">Investment vs Return by Project</div>
            {projectBarRows.length === 0 ? (
              <div className="empty-state">No project data for selected filters.</div>
            ) : (
              <div className="grouped-bars">
                {projectBarRows.map((project) => (
                  <div key={project.id} className="grouped-row">
                    <div className="bar-label">
                      <span className="bar-name">{project.name}</span>
                      <div className="table-subtitle">{project.projectName}</div>
                    </div>
                    <div className="grouped-track">
                      <span
                        className="grouped-bar investment"
                        style={{ width: `${(project.investment / maxInvestment) * 100}%` }}
                      />
                      <span
                        className="grouped-bar return"
                        style={{ width: `${(project.returnValue / maxReturn) * 100}%` }}
                      />
                    </div>
                    <span className="bar-count">{formatCurrency(project.returnValue)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="card trend-panel">
            <div className="card-title">Cumulative Investment vs Return</div>
            <LineChart
              labels={trendPeriods.map((period) => period.label)}
              series={[
                {
                  label: "Investment",
                  color: "#2f4ea2",
                  values: trendSeries.cumulativeInvestment
                },
                {
                  label: "Return",
                  color: "#10b981",
                  values: trendSeries.cumulativeReturn
                }
              ]}
            />
            <div className="trend-legend">
              <span><i className="legend-dot" style={{ background: "#2f4ea2" }} /> Investment</span>
              <span><i className="legend-dot" style={{ background: "#10b981" }} /> Return</span>
            </div>
          </div>
        </div>
      </section>

      <section className="zone">
        <div className="zone-header">
          <div>
            <div className="zone-eyebrow">Decision Zone</div>
            <h2>ROI & Payback Analysis</h2>
            <p className="zone-sub">Rank projects by ROI impact and payback pressure.</p>
          </div>
        </div>
        <div className="mandays-grid">
          <div className="card">
            <div className="card-title">ROI Matrix (Impact × Effort)</div>
            {roiMatrix.length === 0 ? (
              <div className="empty-state">No ROI data available.</div>
            ) : (
              <div className="roi-matrix">
                {roiMatrix.map((project) => (
                  <div
                    key={project.id}
                    className={`roi-dot ${project.tone}`}
                    style={{
                      left: `${project.x}%`,
                      top: `${project.y}%`,
                      width: `${project.size}px`,
                      height: `${project.size}px`
                    }}
                    title={`${project.name} · ROI ${formatPercent(project.roi)}`}
                  />
                ))}
                <div className="roi-axis">
                  <span>Low Invest</span>
                  <span>High Invest</span>
                </div>
                <div className="roi-axis vertical">
                  <span>High ROI</span>
                  <span>Low ROI</span>
                </div>
              </div>
            )}
          </div>
          <div className="card">
            <div className="card-title">Payback Period Distribution</div>
            {paybackRows.length === 0 ? (
              <div className="empty-state">No payback data available.</div>
            ) : (
              <div className="payback-list">
                {paybackRows.map((project) => (
                  <div key={project.id} className="bar-row">
                    <div className="bar-label">
                      <span className="bar-name">{project.name}</span>
                      <div className="table-subtitle">{project.projectName}</div>
                    </div>
                    <div className="progress-track compact">
                      <span style={{ width: `${Math.min((project.paybackMonths / 24) * 100, 100)}%` }} />
                    </div>
                    <span className="bar-count">{formatMonths(project.paybackMonths)}</span>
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
            <div className="zone-eyebrow">Efficiency</div>
            <h2>Cost Breakdown & Efficiency</h2>
            <p className="zone-sub">See cost composition and benchmarking metrics.</p>
          </div>
        </div>
        <div className="mandays-grid">
          <div className="card">
            <div className="card-title">Cost Breakdown</div>
            {costBreakdown.length === 0 ? (
              <div className="empty-state">No cost data available.</div>
            ) : (
              <div className="worktype-donut">
                <div
                  className="donut-ring"
                  style={{
                    background: `conic-gradient(${costBreakdown
                      .map((item, index) => {
                        const total = costBreakdown.reduce((sum, current) => sum + current.value, 0);
                        const start = costBreakdown
                          .slice(0, index)
                          .reduce(
                            (sum, current) =>
                              sum + (total > 0 ? (current.value / total) * 100 : 0),
                            0
                          );
                        const end = start + (total > 0 ? (item.value / total) * 100 : 0);
                        return `${item.color} ${start}% ${end}%`;
                      })
                      .join(",")})`
                  }}
                />
                <div className="donut-legend">
                  {costBreakdown.map((item) => (
                    <div key={item.label} className="donut-legend-item">
                      <span className="legend-dot" style={{ background: item.color }} />
                      <span>{item.label}</span>
                      <span className="donut-value">{formatCurrency(item.value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="card">
            <div className="card-title">Cost Efficiency Metrics</div>
            <div className="efficiency-grid">
              {efficiencyMetrics.map((metric) => (
                <div key={metric.label} className="efficiency-card">
                  <div className="efficiency-value">{metric.value}</div>
                  <div className="efficiency-label">{metric.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="zone">
        <div className="zone-header">
          <div>
            <div className="zone-eyebrow">Decision Table</div>
            <h2>Project Comparison & Decision Table</h2>
            <p className="zone-sub">Sort by ROI or payback to guide investment decisions.</p>
          </div>
          <button type="button" className="filter-reset" onClick={handleExport}>
            Export CSV
          </button>
        </div>
        <div className="card table-card roi-table">
          <div className="table-row table-header">
            <span>Project</span>
            <button type="button" className="table-sort" onClick={() => handleSort("investment")}>
              Investment
            </button>
            <button type="button" className="table-sort" onClick={() => handleSort("return")}>
              Return
            </button>
            <button type="button" className="table-sort" onClick={() => handleSort("roi")}>
              ROI %
            </button>
            <button type="button" className="table-sort" onClick={() => handleSort("payback")}>
              Payback
            </button>
            <span>Strategic Impact</span>
            <span>Decision</span>
          </div>
          {sortedDetailRows.length === 0 ? (
            <div className="table-empty">No project data available.</div>
          ) : (
            sortedDetailRows.map((row) => (
              <div key={row.key} className="table-row">
                <div>
                  <div className="table-title">{row.name}</div>
                  {row.projectName && row.projectName !== row.name ? (
                    <div className="table-subtitle">{row.projectName}</div>
                  ) : null}
                </div>
                <span>{formatCurrency(row.investment)}</span>
                <span>{formatCurrency(row.returnValue)}</span>
                <span className={row.roi >= 0 ? "variance-low" : "variance-high"}>
                  {formatPercent(row.roi)}
                </span>
                <span>{formatMonths(row.paybackMonths)}</span>
                <span>{row.impact}</span>
                <span className={`decision-tag ${row.decision.toLowerCase()}`}>{row.decision}</span>
              </div>
            ))
          )}
        </div>
      </section>
    </>
  );
}

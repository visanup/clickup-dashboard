import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import Topbar from "../components/layout/Topbar";
import { useDashboardData } from "../hooks/useDashboardData";
import type { DashboardTask } from "../types/dashboard";
import { formatDateInput } from "../utils/formatters";

type StrategyPillar = "Cost Reduction" | "Quality" | "Speed" | "Compliance" | "Innovation";
type ProjectStage = "Idea" | "PoC" | "Prototype" | "Production";
type RiskLevel = "Low" | "Medium" | "High";
type PriorityLevel = "Low" | "Medium" | "High";
type Decision = "GO" | "HOLD" | "STOP";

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
  projectLabel: string;
  createdDate: number | null;
  pillar: StrategyPillar;
  stage: ProjectStage;
  riskLevel: RiskLevel;
  isOverdue: boolean;
};

type ProjectSummary = {
  id: string;
  name: string;
  projectName: string;
  business: string;
  pillar: StrategyPillar;
  stage: ProjectStage;
  investment: number;
  returnValue: number;
  roi: number;
  paybackMonths: number;
  riskLevel: RiskLevel;
  priority: PriorityLevel;
  decision: Decision;
};

type TrendSeries = {
  label: string;
  color: string;
  values: number[];
};

type SortKey = "roi" | "priority";

const strategyPillars: StrategyPillar[] = [
  "Cost Reduction",
  "Quality",
  "Speed",
  "Compliance",
  "Innovation"
];

const stageOptions: ProjectStage[] = ["Idea", "PoC", "Prototype", "Production"];
const quarterOptions = ["Q1", "Q2", "Q3", "Q4"];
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

const toMandays = (task: DashboardTask) => {
  if (!task.timeEstimate) {
    return 0;
  }
  return task.timeEstimate / (60 * 60 * 1000) / 8;
};

const inferPillar = (task: DashboardTask): StrategyPillar => {
  const workType = normalizeOption(task.workType).toLowerCase();
  const business = normalizeOption(task.businessName).toLowerCase();
  const department = normalizeOption(task.departmentName).toLowerCase();
  const project = normalizeOption(task.projectName).toLowerCase();

  if (business.includes("compliance") || department.includes("compliance")) {
    return "Compliance";
  }
  if (workType.includes("cost") || workType.includes("automation") || workType === "au") {
    return "Cost Reduction";
  }
  if (business.includes("quality") || project.includes("quality")) {
    return "Quality";
  }
  if (workType.includes("speed") || project.includes("speed")) {
    return "Speed";
  }
  if (workType.includes("ai") || workType.includes("innovation") || project.includes("innovation")) {
    return "Innovation";
  }
  return strategyPillars[Math.abs(task.id.charCodeAt(0)) % strategyPillars.length];
};

const inferStage = (statusLabel: StatusLabel): ProjectStage => {
  if (statusLabel === "COMPLETE") {
    return "Production";
  }
  if (statusLabel === "IN PROGRESS") {
    return "PoC";
  }
  if (statusLabel === "ON HOLD" || statusLabel === "AT RISK" || statusLabel === "UPDATE REQUIRED") {
    return "Prototype";
  }
  if (statusLabel === "PLANNING") {
    return "PoC";
  }
  return "Idea";
};

const inferRiskLevel = (statusLabel: StatusLabel, isOverdue: boolean): RiskLevel => {
  if (statusLabel === "AT RISK" || statusLabel === "UPDATE REQUIRED" || isOverdue) {
    return "High";
  }
  if (statusLabel === "ON HOLD") {
    return "Medium";
  }
  return "Low";
};

const stageRank: Record<ProjectStage, number> = {
  Idea: 0,
  PoC: 1,
  Prototype: 2,
  Production: 3
};

const riskRank: Record<RiskLevel, number> = {
  Low: 0,
  Medium: 1,
  High: 2
};

const priorityRank: Record<PriorityLevel, number> = {
  Low: 0,
  Medium: 1,
  High: 2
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

const formatMonthLabel = (timestamp: number) => {
  return new Intl.DateTimeFormat("en-US", { month: "short" }).format(new Date(timestamp));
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

export default function PortfolioStrategy() {
  const { data, error, loading } = useDashboardData();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [rangeStartDays, setRangeStartDays] = useState(365);
  const [rangeEndDays, setRangeEndDays] = useState(0);
  const [selectedYears, setSelectedYears] = useState<string[]>([]);
  const [selectedQuarters, setSelectedQuarters] = useState<string[]>([]);
  const [selectedBusinesses, setSelectedBusinesses] = useState<string[]>([]);
  const [selectedPillars, setSelectedPillars] = useState<string[]>([]);
  const [selectedStages, setSelectedStages] = useState<string[]>([]);
  const [tableSort, setTableSort] = useState<{ key: SortKey; direction: "asc" | "desc" }>({
    key: "roi",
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
      const projectLabel = normalizeOption(task.projectCode ?? task.listName ?? task.projectName);
      const createdDate = task.createdDate ?? task.startDate ?? task.dueDate ?? null;
      const isOverdue =
        !!task.dueDate &&
        task.dueDate < Date.now() &&
        statusLabel !== "COMPLETE" &&
        statusLabel !== "CANCELLED";
      const pillar = inferPillar(task);
      const stage = inferStage(statusLabel);
      const riskLevel = inferRiskLevel(statusLabel, isOverdue);

      return {
        ...task,
        statusLabel,
        projectLabel,
        createdDate,
        pillar,
        stage,
        riskLevel,
        isOverdue
      };
    });
  }, [tasks]);

  const yearOptions = useMemo(() => {
    const years = new Set<number>();
    normalizedTasks.forEach((task) => {
      if (task.createdDate) {
        years.add(new Date(task.createdDate).getFullYear());
      }
    });
    if (years.size === 0) {
      years.add(new Date().getFullYear());
    }
    return Array.from(years)
      .sort((a, b) => b - a)
      .map((year) => `${year}`);
  }, [normalizedTasks]);

  const businessOptions = useMemo(() => {
    const set = new Set<string>();
    normalizedTasks.forEach((task) => set.add(normalizeOption(task.businessName)));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [normalizedTasks]);

  useEffect(() => {
    if (initializedFilters.current) {
      return;
    }
    if (!data && normalizedTasks.length === 0) {
      return;
    }
    setSelectedYears(yearOptions);
    setSelectedQuarters(quarterOptions);
    setSelectedBusinesses(businessOptions);
    setSelectedPillars(strategyPillars);
    setSelectedStages(stageOptions);
    initializedFilters.current = true;
  }, [data, normalizedTasks.length, yearOptions, businessOptions]);

  const timeBounds = useMemo(
    () => getScaleRangeBounds(rangeStartDays, rangeEndDays, new Date()),
    [rangeStartDays, rangeEndDays]
  );

  const filteredTasks = useMemo(() => {
    return normalizedTasks.filter((task) => {
      const date = task.createdDate;
      if (!matchesDateRange(date, timeBounds)) {
        return false;
      }
      if (date) {
        const year = `${new Date(date).getFullYear()}`;
        const quarter = `Q${Math.floor(new Date(date).getMonth() / 3) + 1}`;
        if (selectedYears.length > 0 && !selectedYears.includes(year)) {
          return false;
        }
        if (selectedQuarters.length > 0 && !selectedQuarters.includes(quarter)) {
          return false;
        }
      }
      if (selectedBusinesses.length > 0 && !selectedBusinesses.includes(normalizeOption(task.businessName))) {
        return false;
      }
      if (selectedPillars.length > 0 && !selectedPillars.includes(task.pillar)) {
        return false;
      }
      if (selectedStages.length > 0 && !selectedStages.includes(task.stage)) {
        return false;
      }
      return true;
    });
  }, [
    normalizedTasks,
    selectedYears,
    selectedQuarters,
    selectedBusinesses,
    selectedPillars,
    selectedStages,
    timeBounds
  ]);

  const projectSummaries = useMemo<ProjectSummary[]>(() => {
    const projectMap = new Map<string, NormalizedTask[]>();
    filteredTasks.forEach((task) => {
      const list = projectMap.get(task.projectLabel) ?? [];
      list.push(task);
      projectMap.set(task.projectLabel, list);
    });

    return Array.from(projectMap.entries()).map(([project, projectTasks]) => {
      const projectName = normalizeOption(
        projectTasks[0]?.projectName ?? projectTasks[0]?.listName ?? project
      );
      const total = projectTasks.length;
      const completed = projectTasks.filter((task) => task.statusLabel === "COMPLETE").length;
      const completionRate = total > 0 ? completed / total : 0;
      const totalMandays = projectTasks.reduce((sum, task) => sum + toMandays(task), 0);
      const investment = totalMandays * costPerManday;
      const returnValue = investment * (0.55 + 0.85 * completionRate);
      const roi = investment > 0 ? (returnValue - investment) / investment : 0;
      const paybackMonths = returnValue > 0 ? (investment * 12) / returnValue : 0;

      const pillarCounts = projectTasks.reduce<Record<string, number>>((acc, task) => {
        acc[task.pillar] = (acc[task.pillar] ?? 0) + 1;
        return acc;
      }, {});
      const pillar =
        (Object.keys(pillarCounts).sort((a, b) => pillarCounts[b] - pillarCounts[a])[0] ??
          strategyPillars[0]) as StrategyPillar;

      const stage =
        projectTasks
          .map((task) => task.stage)
          .sort((a, b) => stageRank[b] - stageRank[a])[0] ?? "Idea";

      const riskLevel =
        projectTasks
          .map((task) => task.riskLevel)
          .sort((a, b) => riskRank[b] - riskRank[a])[0] ?? "Low";

      const business = normalizeOption(projectTasks[0]?.businessName);

      const priorityBase = roi > 0.35 ? "High" : roi > 0.15 ? "Medium" : "Low";
      const priority =
        riskLevel === "High" && roi < 0.2 ? "Low" : (priorityBase as PriorityLevel);

      const decision: Decision =
        roi > 0.3 && riskLevel === "Low" ? "GO" : roi > 0 && riskLevel !== "High" ? "HOLD" : "STOP";

      return {
        id: project,
        name: project,
        projectName,
        business,
        pillar,
        stage,
        investment,
        returnValue,
        roi,
        paybackMonths,
        riskLevel,
        priority,
        decision
      };
    });
  }, [filteredTasks]);

  const totalProjects = projectSummaries.length;
  const totalInvestment = projectSummaries.reduce((sum, project) => sum + project.investment, 0);
  const totalReturn = projectSummaries.reduce((sum, project) => sum + project.returnValue, 0);
  const portfolioRoi = totalInvestment > 0 ? (totalReturn - totalInvestment) / totalInvestment : 0;
  const averagePayback =
    projectSummaries.length > 0
      ? projectSummaries.reduce((sum, project) => sum + project.paybackMonths, 0) /
        projectSummaries.length
      : 0;

  const highRiskProjects = projectSummaries.filter((project) => project.riskLevel === "High").length;
  const portfolioHealth =
    portfolioRoi > 0.25 && highRiskProjects <= 1
      ? "Healthy"
      : portfolioRoi > 0 && highRiskProjects <= 3
        ? "Watch"
        : "Risk";
  const healthTone =
    portfolioHealth === "Healthy" ? "status-healthy" : portfolioHealth === "Watch" ? "status-watch" : "status-stop";

  const matrixProjects = useMemo(() => {
    return [...projectSummaries].sort((a, b) => b.investment - a.investment).slice(0, 6);
  }, [projectSummaries]);

  const maxInvestment = Math.max(1, ...projectSummaries.map((project) => project.investment));
  const maxReturn = Math.max(1, ...projectSummaries.map((project) => project.returnValue));

  const valueMapProjects = useMemo(() => {
    return [...projectSummaries].sort((a, b) => b.returnValue - a.returnValue).slice(0, 10);
  }, [projectSummaries]);

  const strategyTotals = useMemo(() => {
    return strategyPillars.map((pillar) => {
      const projects = projectSummaries.filter((project) => project.pillar === pillar);
      const investment = projects.reduce((sum, project) => sum + project.investment, 0);
      const returnValue = projects.reduce((sum, project) => sum + project.returnValue, 0);
      return { pillar, investment, returnValue };
    });
  }, [projectSummaries]);

  const maturityTotals = useMemo(() => {
    return stageOptions.map((stage) => ({
      stage,
      count: projectSummaries.filter((project) => project.stage === stage).length
    }));
  }, [projectSummaries]);

  const maxMaturityCount = Math.max(1, ...maturityTotals.map((row) => row.count));

  const riskScatterProjects = useMemo(() => {
    const roiMax = Math.max(...projectSummaries.map((project) => project.roi), 0.4);
    const roiMin = Math.min(...projectSummaries.map((project) => project.roi), -0.2);
    const roiRange = roiMax - roiMin || 1;
    return projectSummaries.map((project) => ({
      ...project,
      x: ((project.roi - roiMin) / roiRange) * 100,
      y: 100 - (riskRank[project.riskLevel] / Math.max(riskRank.High, 1)) * 100
    }));
  }, [projectSummaries]);

  const trendPeriods = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
      const start = new Date(date.getFullYear(), date.getMonth(), 1).getTime();
      const end = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999).getTime();
      return { label: formatMonthLabel(start), start, end };
    });
  }, []);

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
        return sum + investment * (0.55 + 0.85 * completion);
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
      cumulativeReturn,
      labels: trendPeriods.map((period) => period.label)
    };
  }, [trendPeriods, filteredTasks]);

  const sortedRows = useMemo(() => {
    const rows = [...projectSummaries];
    const direction = tableSort.direction === "asc" ? 1 : -1;
    rows.sort((a, b) => {
      if (tableSort.key === "priority") {
        return (priorityRank[a.priority] - priorityRank[b.priority]) * direction;
      }
      return (a.roi - b.roi) * direction;
    });
    return rows;
  }, [projectSummaries, tableSort]);

  const handleResetFilters = () => {
    setRangeStartDays(365);
    setRangeEndDays(0);
    setSelectedYears(yearOptions);
    setSelectedQuarters(quarterOptions);
    setSelectedBusinesses(businessOptions);
    setSelectedPillars(strategyPillars);
    setSelectedStages(stageOptions);
  };

  const handleSort = (key: SortKey) => {
    setTableSort((prev) => {
      if (prev.key === key) {
        return { key, direction: prev.direction === "asc" ? "desc" : "asc" };
      }
      return { key, direction: "desc" };
    });
  };

  const handleExport = () => {
    const header = [
      "Project Code",
      "Project Name",
      "Pillar",
      "Stage",
      "Investment",
      "Return",
      "ROI",
      "Payback Months",
      "Risk Level",
      "Priority",
      "Decision"
    ];
    const rows = sortedRows.map((row) => [
      row.name,
      row.projectName,
      row.pillar,
      row.stage,
      row.investment.toFixed(0),
      row.returnValue.toFixed(0),
      row.roi.toFixed(2),
      row.paybackMonths.toFixed(1),
      row.riskLevel,
      row.priority,
      row.decision
    ]);
    const csv = [header, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "portfolio-strategy.csv");
    link.click();
    URL.revokeObjectURL(url);
  };

  const yearSummary = summarizeSelection(selectedYears, yearOptions, "All Years");
  const quarterSummary = summarizeSelection(selectedQuarters, quarterOptions, "All Quarters");
  const businessSummary = summarizeSelection(selectedBusinesses, businessOptions, "All BU");
  const pillarSummary = summarizeSelection(selectedPillars, strategyPillars, "All Pillars");
  const stageSummary = summarizeSelection(selectedStages, stageOptions, "All Stages");

  const heroMeta = (
    <>
      <div className="hero-chip">Projects {totalProjects}</div>
      <div className="hero-chip">Investment {formatCurrency(totalInvestment)}</div>
      <div className="hero-chip">ROI {formatPercent(portfolioRoi)}</div>
    </>
  );

  return (
    <>
      <Topbar
        title="Portfolio & Strategy"
        description="Strategic alignment, investment focus, and board-level portfolio health."
        meta={heroMeta}
      />

      {loading ? <section className="notice">Loading dashboard data...</section> : null}
      {error ? <section className="notice warning">Failed to load data - {error}</section> : null}

      <section className="global-filters sticky">
        <div className="filter-title-row">
          <div className="filter-title">Global Strategy Filters</div>
          <button type="button" className="filter-reset" onClick={handleResetFilters}>
            Reset Filters
          </button>
        </div>
        <div className="global-filter-bar execution">
          <div className="filter-row primary execution">
            <div className="filter-group">
              <div className="filter-label">Year</div>
              <div className="dropdown-row">
                <FilterDropdown
                  id="year"
                  label="Year"
                  summary={yearSummary}
                  openId={openDropdown}
                  onToggle={toggleDropdown}
                >
                  <div className="dropdown-actions">
                    <button
                      type="button"
                      className="dropdown-action"
                      onClick={() => selectAllOptions(yearOptions, setSelectedYears)}
                    >
                      Select all
                    </button>
                  </div>
                  <div className="dropdown-list">
                    {yearOptions.map((year) => (
                      <label key={year} className="dropdown-option">
                        <input
                          type="checkbox"
                          checked={selectedYears.includes(year)}
                          onChange={() => toggleSelection(year, setSelectedYears)}
                        />
                        <span className="option-label">{year}</span>
                      </label>
                    ))}
                  </div>
                </FilterDropdown>
              </div>
            </div>
            <div className="filter-group">
              <div className="filter-label">Quarter</div>
              <div className="dropdown-row">
                <FilterDropdown
                  id="quarter"
                  label="Quarter"
                  summary={quarterSummary}
                  openId={openDropdown}
                  onToggle={toggleDropdown}
                >
                  <div className="dropdown-actions">
                    <button
                      type="button"
                      className="dropdown-action"
                      onClick={() => selectAllOptions(quarterOptions, setSelectedQuarters)}
                    >
                      Select all
                    </button>
                  </div>
                  <div className="dropdown-list">
                    {quarterOptions.map((quarter) => (
                      <label key={quarter} className="dropdown-option">
                        <input
                          type="checkbox"
                          checked={selectedQuarters.includes(quarter)}
                          onChange={() => toggleSelection(quarter, setSelectedQuarters)}
                        />
                        <span className="option-label">{quarter}</span>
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
                  label="BU"
                  summary={businessSummary}
                  openId={openDropdown}
                  onToggle={toggleDropdown}
                  panelClassName="wide"
                >
                  <div className="dropdown-actions">
                    <button
                      type="button"
                      className="dropdown-action"
                      onClick={() => selectAllOptions(businessOptions, setSelectedBusinesses)}
                    >
                      Select all
                    </button>
                  </div>
                  <div className="dropdown-list wide">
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
              <div className="filter-label">Strategy Pillar</div>
              <div className="dropdown-row">
                <FilterDropdown
                  id="pillar"
                  label="Pillar"
                  summary={pillarSummary}
                  openId={openDropdown}
                  onToggle={toggleDropdown}
                >
                  <div className="dropdown-actions">
                    <button
                      type="button"
                      className="dropdown-action"
                      onClick={() => selectAllOptions(strategyPillars, setSelectedPillars)}
                    >
                      Select all
                    </button>
                  </div>
                  <div className="dropdown-list">
                    {strategyPillars.map((pillar) => (
                      <label key={pillar} className="dropdown-option">
                        <input
                          type="checkbox"
                          checked={selectedPillars.includes(pillar)}
                          onChange={() => toggleSelection(pillar, setSelectedPillars)}
                        />
                        <span className="option-label">{pillar}</span>
                      </label>
                    ))}
                  </div>
                </FilterDropdown>
              </div>
            </div>
            <div className="filter-group">
              <div className="filter-label">Project Stage</div>
              <div className="dropdown-row">
                <FilterDropdown
                  id="stage"
                  label="Stage"
                  summary={stageSummary}
                  openId={openDropdown}
                  onToggle={toggleDropdown}
                >
                  <div className="dropdown-actions">
                    <button
                      type="button"
                      className="dropdown-action"
                      onClick={() => selectAllOptions(stageOptions, setSelectedStages)}
                    >
                      Select all
                    </button>
                  </div>
                  <div className="dropdown-list">
                    {stageOptions.map((stage) => (
                      <label key={stage} className="dropdown-option">
                        <input
                          type="checkbox"
                          checked={selectedStages.includes(stage)}
                          onChange={() => toggleSelection(stage, setSelectedStages)}
                        />
                        <span className="option-label">{stage}</span>
                      </label>
                    ))}
                  </div>
                </FilterDropdown>
              </div>
            </div>
          </div>
          <div className="filter-row secondary">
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
          </div>
        </div>
      </section>

      <section className="kpi-strip">
        <div className="card kpi-strip-card">
          <div className="kpi-strip-icon">Projects</div>
          <div>
            <div className="kpi-strip-value">{totalProjects}</div>
            <div className="kpi-strip-label">Total Projects</div>
          </div>
        </div>
        <div className="card kpi-strip-card">
          <div className="kpi-strip-icon">Invest</div>
          <div>
            <div className="kpi-strip-value">{formatCurrency(totalInvestment)}</div>
            <div className="kpi-strip-label">Total Investment</div>
          </div>
        </div>
        <div className="card kpi-strip-card">
          <div className="kpi-strip-icon">Return</div>
          <div>
            <div className="kpi-strip-value">{formatCurrency(totalReturn)}</div>
            <div className="kpi-strip-label">Total Expected Return</div>
          </div>
        </div>
        <div className="card kpi-strip-card">
          <div className="kpi-strip-icon">ROI</div>
          <div>
            <div className="kpi-strip-value">{formatPercent(portfolioRoi)}</div>
            <div className="kpi-strip-label">Portfolio ROI</div>
          </div>
        </div>
        <div className="card kpi-strip-card">
          <div className="kpi-strip-icon">Payback</div>
          <div>
            <div className="kpi-strip-value">{formatMonths(averagePayback)}</div>
            <div className="kpi-strip-label">Avg Payback</div>
          </div>
        </div>
        <div className="card kpi-strip-card">
          <div className="kpi-strip-icon">Health</div>
          <div>
            <div className={`kpi-strip-value badge ${healthTone}`}>{portfolioHealth}</div>
            <div className="kpi-strip-label">Portfolio Health</div>
          </div>
        </div>
      </section>

      <section className="zone">
        <div className="zone-header">
          <div>
            <div className="zone-eyebrow">Alignment</div>
            <h2>Strategic Alignment & Value Map</h2>
            <p className="zone-sub">See where capital flows across strategy pillars and business value.</p>
          </div>
        </div>
        <div className="portfolio-grid">
          <div className="card">
            <div className="card-title">Strategy Alignment Matrix</div>
            {matrixProjects.length === 0 ? (
              <div className="empty-state">No strategy alignment data for selected filters.</div>
            ) : (
              <div className="strategy-matrix">
                <div className="strategy-matrix-header">
                  <span>Project</span>
                  {strategyPillars.map((pillar) => (
                    <span key={pillar}>{pillar}</span>
                  ))}
                </div>
                {matrixProjects.map((project) => (
                  <div key={project.id} className="strategy-matrix-row">
                    <div className="strategy-project">
                      <div className="table-title">{project.name}</div>
                      {project.projectName && project.projectName !== project.name ? (
                        <div className="table-subtitle">{project.projectName}</div>
                      ) : null}
                    </div>
                    {strategyPillars.map((pillar) => {
                      const isMatch = project.pillar === pillar;
                      const size = 10 + (project.investment / maxInvestment) * 18;
                      const tone = project.roi >= 0 ? "positive" : "negative";
                      return (
                        <div key={`${project.id}-${pillar}`} className="strategy-cell">
                          {isMatch ? (
                            <span
                              className={`strategy-dot ${tone}`}
                              style={{ width: `${size}px`, height: `${size}px` }}
                            />
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="card">
            <div className="card-title">Value vs Effort Map</div>
            {valueMapProjects.length === 0 ? (
              <div className="empty-state">No value map data for selected filters.</div>
            ) : (
              <div className="value-map">
                <div className="value-map-axis x">Low Effort -&gt; High Effort</div>
                <div className="value-map-axis y">Low Value -&gt; High Value</div>
                <div className="value-map-quadrant quick">Quick Wins</div>
                <div className="value-map-quadrant strategic">Strategic Bets</div>
                <div className="value-map-quadrant low">Low Value</div>
                <div className="value-map-quadrant avoid">Avoid</div>
                {valueMapProjects.map((project) => {
                  const x = (project.investment / maxInvestment) * 100;
                  const y = 100 - (project.returnValue / maxReturn) * 100;
                  const size = 10 + (project.returnValue / maxReturn) * 18;
                  return (
                    <span
                      key={project.id}
                      className={`value-dot ${project.pillar.replace(/\s/g, "-").toLowerCase()}`}
                      style={{ left: `${x}%`, top: `${y}%`, width: `${size}px`, height: `${size}px` }}
                      title={`${project.name} | ROI ${formatPercent(project.roi)}`}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="zone">
        <div className="zone-header">
          <div>
            <div className="zone-eyebrow">Portfolio Cash</div>
            <h2>Portfolio Investment & Return Overview</h2>
            <p className="zone-sub">Track investment vs return by strategy and cumulative cashflow.</p>
          </div>
        </div>
        <div className="portfolio-grid">
          <div className="card">
            <div className="card-title">Investment vs Return by Strategy</div>
            {strategyTotals.length === 0 ? (
              <div className="empty-state">No strategy totals available.</div>
            ) : (
              <div className="grouped-bars">
                {strategyTotals.map((row) => (
                  <div key={row.pillar} className="grouped-row">
                    <span className="bar-name">{row.pillar}</span>
                    <div className="grouped-track">
                      <span
                        className="grouped-bar investment"
                        style={{ width: `${(row.investment / maxInvestment) * 100}%` }}
                      />
                      <span
                        className="grouped-bar return"
                        style={{ width: `${(row.returnValue / maxReturn) * 100}%` }}
                      />
                    </div>
                    <span className="bar-count">{formatCurrency(row.returnValue)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="card trend-panel">
            <div className="card-title">Cumulative Portfolio Cashflow</div>
            <LineChart
              labels={trendSeries.labels}
              series={[
                { label: "Investment", color: "#2f4ea2", values: trendSeries.cumulativeInvestment },
                { label: "Return", color: "#10b981", values: trendSeries.cumulativeReturn }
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
            <div className="zone-eyebrow">Sustainability</div>
            <h2>Portfolio Risk & Maturity</h2>
            <p className="zone-sub">Balance project maturity with risk-adjusted ROI.</p>
          </div>
        </div>
        <div className="portfolio-grid">
          <div className="card">
            <div className="card-title">Project Maturity Distribution</div>
            <div className="list">
              {maturityTotals.map((row) => (
                <div key={row.stage} className="bar-row">
                  <span className="bar-name">{row.stage}</span>
                  <div className="progress-track compact">
                    <span style={{ width: `${(row.count / maxMaturityCount) * 100}%` }} />
                  </div>
                  <span className="bar-count">{row.count}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="card-title">Risk-adjusted ROI</div>
            {riskScatterProjects.length === 0 ? (
              <div className="empty-state">No risk data available.</div>
            ) : (
              <div className="risk-scatter">
                <div className="risk-scatter-axis x">Low ROI -&gt; High ROI</div>
                <div className="risk-scatter-axis y">Low Risk -&gt; High Risk</div>
                {riskScatterProjects.map((project) => (
                  <span
                    key={project.id}
                    className={`risk-dot ${project.riskLevel.toLowerCase()}`}
                    style={{ left: `${project.x}%`, top: `${project.y}%` }}
                    title={`${project.name} | ROI ${formatPercent(project.roi)}`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="zone">
        <div className="zone-header">
          <div>
            <div className="zone-eyebrow">Board Action</div>
            <h2>Strategic Decision Table</h2>
            <p className="zone-sub">Sort by ROI or strategic priority to drive decisions.</p>
          </div>
          <button type="button" className="filter-reset" onClick={handleExport}>
            Export CSV
          </button>
        </div>
        <div className="card table-card portfolio-strategy-table">
          <div className="table-row table-header">
            <span>Project</span>
            <span>Pillar</span>
            <span>Stage</span>
            <span>Investment</span>
            <span>Return</span>
            <button type="button" className="table-sort" onClick={() => handleSort("roi")}>
              ROI
            </button>
            <span>Payback</span>
            <span>Risk</span>
            <button type="button" className="table-sort" onClick={() => handleSort("priority")}>
              Priority
            </button>
            <span>Decision</span>
          </div>
          {sortedRows.length === 0 ? (
            <div className="table-empty">No portfolio records available.</div>
          ) : (
            sortedRows.map((row) => (
              <div
                key={row.id}
                className={`table-row ${row.riskLevel === "High" || row.roi < 0 ? "misaligned" : ""}`}
              >
                <div>
                  <div className="table-title">{row.name}</div>
                  {row.projectName && row.projectName !== row.name ? (
                    <div className="table-subtitle">{row.projectName}</div>
                  ) : null}
                </div>
                <span>{row.pillar}</span>
                <span>{row.stage}</span>
                <span>{formatCurrency(row.investment)}</span>
                <span>{formatCurrency(row.returnValue)}</span>
                <span className={row.roi >= 0 ? "variance-low" : "variance-high"}>
                  {formatPercent(row.roi)}
                </span>
                <span>{formatMonths(row.paybackMonths)}</span>
                <span className={`pill ${row.riskLevel.toLowerCase()}`}>
                  <span className="pill-dot" />
                  {row.riskLevel}
                </span>
                <span className={`priority-tag ${row.priority.toLowerCase()}`}>{row.priority}</span>
                <span className={`decision-tag ${row.decision.toLowerCase()}`}>{row.decision}</span>
              </div>
            ))
          )}
        </div>
      </section>
    </>
  );
}

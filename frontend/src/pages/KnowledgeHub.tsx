import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import Topbar from "../components/layout/Topbar";
import { useDashboardData } from "../hooks/useDashboardData";
import type { DashboardTask } from "../types/dashboard";
import { formatDateInput, formatDays, formatShortDate } from "../utils/formatters";

type Category = "Template" | "Automation" | "AI Model" | "SOP" | "Lesson Learned";
type WorkType = "AI" | "Automation" | "AUI";
type Technology = "Python" | "Node" | "Power BI" | "RPA" | "Vision";
type Maturity = "PoC" | "Prod";
type ReusePotential = "Low" | "Medium" | "High";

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

type KnowledgeAsset = {
  id: string;
  name: string;
  category: Category;
  workType: WorkType;
  technology: Technology;
  project: string;
  owner: string;
  reuseCount: number;
  rating: number;
  lastUpdated: number;
  timeSaved: number;
  description: string;
  useCases: string[];
  dependencies: string[];
  related: string[];
};

type LessonEntry = {
  id: string;
  category: string;
  summary: string;
  project: string;
  impact: {
    cost: number;
    time: number;
    quality: number;
  };
};

type CatalogRow = {
  id: string;
  name: string;
  type: string;
  maturity: Maturity;
  owner: string;
  reusePotential: ReusePotential;
  roi: number;
};

type NormalizedTask = DashboardTask & {
  statusLabel: StatusLabel;
  projectLabel: string;
  owner: string;
  createdDate: number | null;
};


const categories: Category[] = ["Template", "Automation", "AI Model", "SOP", "Lesson Learned"];
const workTypes: WorkType[] = ["AI", "Automation", "AUI"];
const technologies: Technology[] = ["Python", "Node", "Power BI", "RPA", "Vision"];
const lessonCategories = ["What Worked", "What Failed", "Risk Mitigation", "Cost Reality"];
const impactAreas = ["Cost", "Time", "Quality"];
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

const defaultAssets: KnowledgeAsset[] = [
  {
    id: "asset-intake",
    name: "Automation Intake Checklist",
    category: "Template",
    workType: "Automation",
    technology: "Node",
    project: "Ops Intake",
    owner: "Automation Guild",
    reuseCount: 14,
    rating: 4.7,
    lastUpdated: Date.now() - 45 * dayMs,
    timeSaved: 18,
    description: "Reusable checklist for automation intake and sizing sessions.",
    useCases: ["Kickoff readiness", "Scope lock", "Stakeholder alignment"],
    dependencies: ["ClickUp", "Node"],
    related: ["Ops Intake", "Automation Guild"]
  },
  {
    id: "asset-vision",
    name: "AI Vision QA Model",
    category: "AI Model",
    workType: "AI",
    technology: "Vision",
    project: "Quality Lab",
    owner: "Vision Team",
    reuseCount: 8,
    rating: 4.6,
    lastUpdated: Date.now() - 20 * dayMs,
    timeSaved: 24,
    description: "Vision model package for automated QA and defect screening.",
    useCases: ["Visual inspection", "QA audit", "Defect scoring"],
    dependencies: ["Python", "Vision"],
    related: ["Quality Lab", "AI Guild"]
  },
  {
    id: "asset-release",
    name: "AUI Release Pack",
    category: "SOP",
    workType: "AUI",
    technology: "Power BI",
    project: "AUI Core",
    owner: "AUI Studio",
    reuseCount: 9,
    rating: 4.4,
    lastUpdated: Date.now() - 12 * dayMs,
    timeSaved: 10,
    description: "Standard release pack for AUI dashboards and stakeholder sign-off.",
    useCases: ["Release checklist", "QA handoff", "Stakeholder review"],
    dependencies: ["Power BI", "SharePoint"],
    related: ["AUI Core", "Design Ops"]
  },
  {
    id: "asset-rpa",
    name: "RPA Invoice Bot",
    category: "Automation",
    workType: "Automation",
    technology: "RPA",
    project: "Finance Ops",
    owner: "RPA Squad",
    reuseCount: 11,
    rating: 4.5,
    lastUpdated: Date.now() - 30 * dayMs,
    timeSaved: 16,
    description: "Invoice extraction and validation automation workflow.",
    useCases: ["Invoice intake", "Validation", "ERP upload"],
    dependencies: ["RPA", "SAP"],
    related: ["Finance Ops", "Vendor Sync"]
  },
  {
    id: "asset-pipeline",
    name: "Data Pipeline Template",
    category: "Template",
    workType: "AI",
    technology: "Python",
    project: "Data Ops",
    owner: "Data Platform",
    reuseCount: 12,
    rating: 4.3,
    lastUpdated: Date.now() - 55 * dayMs,
    timeSaved: 20,
    description: "Starter pipeline for ingestion, validation, and feature prep.",
    useCases: ["ETL template", "Feature store", "Batch run"],
    dependencies: ["Python", "Airflow"],
    related: ["Data Ops", "AI Lab"]
  },
  {
    id: "asset-postmortem",
    name: "Incident Postmortem Playbook",
    category: "Lesson Learned",
    workType: "Automation",
    technology: "Node",
    project: "Incident Response",
    owner: "PMO",
    reuseCount: 6,
    rating: 4.2,
    lastUpdated: Date.now() - 18 * dayMs,
    timeSaved: 6,
    description: "Playbook for incident review and learning capture.",
    useCases: ["Incident review", "Root cause analysis", "Preventive actions"],
    dependencies: ["ClickUp", "Docs"],
    related: ["Incident Response", "PMO"]
  },
  {
    id: "asset-dashboard",
    name: "Forecast Dashboard Starter",
    category: "Template",
    workType: "AUI",
    technology: "Power BI",
    project: "Portfolio Planning",
    owner: "BI Studio",
    reuseCount: 7,
    rating: 4.1,
    lastUpdated: Date.now() - 25 * dayMs,
    timeSaved: 8,
    description: "Dashboard starter kit for forecast and scenario planning.",
    useCases: ["Portfolio plan", "Forecast view", "Scenario review"],
    dependencies: ["Power BI", "SQL"],
    related: ["Portfolio Planning", "BI Studio"]
  },
  {
    id: "asset-compliance",
    name: "Compliance Checklist",
    category: "SOP",
    workType: "Automation",
    technology: "Node",
    project: "Compliance",
    owner: "Risk Office",
    reuseCount: 5,
    rating: 4.0,
    lastUpdated: Date.now() - 40 * dayMs,
    timeSaved: 5,
    description: "Reusable compliance checklist for regulated initiatives.",
    useCases: ["Risk review", "Audit prep", "Policy alignment"],
    dependencies: ["Docs", "ClickUp"],
    related: ["Compliance", "Risk Office"]
  }
];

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

const normalizeWorkType = (value: string | null | undefined): WorkType => {
  const normalized = normalizeOption(value).toLowerCase();
  if (normalized.includes("ai") && !normalized.includes("aui")) {
    return "AI";
  }
  if (normalized.includes("automation") || normalized === "au") {
    return "Automation";
  }
  if (normalized.includes("aui") || normalized.includes("app")) {
    return "AUI";
  }
  return "Automation";
};

const seedFromString = (value: string) => {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash);
};

const pickTechnology = (workType: WorkType, seed: number): Technology => {
  if (workType === "AI") {
    return seed % 2 === 0 ? "Python" : "Vision";
  }
  if (workType === "Automation") {
    return seed % 2 === 0 ? "RPA" : "Node";
  }
  return seed % 2 === 0 ? "Power BI" : "Node";
};

const pickCategory = (workType: WorkType, seed: number): Category => {
  if (seed % 7 === 0) {
    return "Lesson Learned";
  }
  if (workType === "AI") {
    return seed % 4 === 0 ? "Template" : "AI Model";
  }
  if (workType === "Automation") {
    return seed % 3 === 0 ? "Template" : "Automation";
  }
  return seed % 4 === 0 ? "SOP" : "Template";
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

const getReusePotential = (reuseCount: number): ReusePotential => {
  if (reuseCount >= 12) {
    return "High";
  }
  if (reuseCount >= 6) {
    return "Medium";
  }
  return "Low";
};

const getMaturity = (rating: number): Maturity => {
  return rating >= 4.4 ? "Prod" : "PoC";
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

export default function KnowledgeHub() {
  const { data, error, loading } = useDashboardData();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [rangeStartDays, setRangeStartDays] = useState(180);
  const [rangeEndDays, setRangeEndDays] = useState(0);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedWorkTypes, setSelectedWorkTypes] = useState<string[]>([]);
  const [selectedTechnologies, setSelectedTechnologies] = useState<string[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedOwners, setSelectedOwners] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);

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
      const owner = normalizeAssigneeName(task.assignees?.[0]?.name || "Unassigned");
      const createdDate = task.createdDate ?? task.startDate ?? task.dueDate ?? null;

      return {
        ...task,
        statusLabel,
        projectLabel,
        owner,
        createdDate
      };
    });
  }, [tasks]);

  const assets = useMemo<KnowledgeAsset[]>(() => {
    if (normalizedTasks.length === 0) {
      return defaultAssets;
    }

    const derived = normalizedTasks.slice(0, 18).map((task, index) => {
      const seed = seedFromString(task.id + task.name + index);
      const workType = normalizeWorkType(task.workType);
      const technology = pickTechnology(workType, seed);
      const category = pickCategory(workType, seed);
      const project = task.projectLabel;
      const owner = task.owner;
      const reuseCount = 3 + (seed % 16);
      const rating = Math.min(4.9, 3.6 + (seed % 14) / 10);
      const lastUpdated = Date.now() - (seed % 120) * dayMs;
      const timeSaved = Math.max(4, reuseCount * 0.6);
      const name = `${project} ${category} Kit`;

      return {
        id: task.id,
        name,
        category,
        workType,
        technology,
        project,
        owner,
        reuseCount,
        rating,
        lastUpdated,
        timeSaved,
        description: `Reusable ${category.toLowerCase()} asset for ${project} delivery.`,
        useCases: ["Reuse onboarding", "Faster delivery", "Reduce rework"],
        dependencies: [technology, "ClickUp"],
        related: [project, owner]
      };
    });

    const merged = [...derived, ...defaultAssets];
    const unique = new Map<string, KnowledgeAsset>();
    merged.forEach((asset) => {
      if (!unique.has(asset.id)) {
        unique.set(asset.id, asset);
      }
    });
    return Array.from(unique.values());
  }, [normalizedTasks]);

  const projectOptions = useMemo(() => {
    const set = new Set<string>();
    assets.forEach((asset) => set.add(asset.project));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [assets]);

  const ownerOptions = useMemo(() => {
    const set = new Set<string>();
    assets.forEach((asset) => set.add(asset.owner));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [assets]);

  useEffect(() => {
    if (initializedFilters.current) {
      return;
    }
    if (!data && assets.length === 0) {
      return;
    }
    setSelectedCategories(categories);
    setSelectedWorkTypes(workTypes);
    setSelectedTechnologies(technologies);
    setSelectedProjects(projectOptions);
    setSelectedOwners(ownerOptions);
    setSelectedAssetId(assets[0]?.id ?? null);
    initializedFilters.current = true;
  }, [data, assets, projectOptions, ownerOptions]);

  const timeBounds = useMemo(
    () => getScaleRangeBounds(rangeStartDays, rangeEndDays, new Date()),
    [rangeStartDays, rangeEndDays]
  );

  const filteredAssets = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return assets.filter((asset) => {
      if (!matchesDateRange(asset.lastUpdated, timeBounds)) {
        return false;
      }
      if (selectedCategories.length > 0 && !selectedCategories.includes(asset.category)) {
        return false;
      }
      if (selectedWorkTypes.length > 0 && !selectedWorkTypes.includes(asset.workType)) {
        return false;
      }
      if (selectedTechnologies.length > 0 && !selectedTechnologies.includes(asset.technology)) {
        return false;
      }
      if (selectedProjects.length > 0 && !selectedProjects.includes(asset.project)) {
        return false;
      }
      if (selectedOwners.length > 0 && !selectedOwners.includes(asset.owner)) {
        return false;
      }
      if (term) {
        const haystack = [
          asset.name,
          asset.description,
          asset.project,
          asset.owner,
          asset.technology,
          asset.category
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(term)) {
          return false;
        }
      }
      return true;
    });
  }, [
    assets,
    selectedCategories,
    selectedWorkTypes,
    selectedTechnologies,
    selectedProjects,
    selectedOwners,
    searchTerm,
    timeBounds
  ]);

  useEffect(() => {
    if (filteredAssets.length === 0) {
      setSelectedAssetId(null);
      return;
    }
    if (!selectedAssetId || !filteredAssets.some((asset) => asset.id === selectedAssetId)) {
      setSelectedAssetId(filteredAssets[0].id);
    }
  }, [filteredAssets, selectedAssetId]);

  const selectedAsset = filteredAssets.find((asset) => asset.id === selectedAssetId) ?? null;

  const totalAssets = filteredAssets.length;
  const totalReuse = filteredAssets.reduce((sum, asset) => sum + asset.reuseCount, 0);
  const totalTimeSaved = filteredAssets.reduce((sum, asset) => sum + asset.timeSaved, 0);
  const avgTimeSaved = totalAssets > 0 ? totalTimeSaved / totalAssets : 0;
  const topRatedAssets = filteredAssets.filter((asset) => asset.rating >= 4.5).length;

  const coverageScore = useMemo(() => {
    if (filteredAssets.length === 0) {
      return 0;
    }
    const categoryCoverage = new Set(filteredAssets.map((asset) => asset.category)).size / categories.length;
    const workCoverage = new Set(filteredAssets.map((asset) => asset.workType)).size / workTypes.length;
    const techCoverage = new Set(filteredAssets.map((asset) => asset.technology)).size / technologies.length;
    return Math.round(((categoryCoverage + workCoverage + techCoverage) / 3) * 100);
  }, [filteredAssets]);

  const reusableAssets = filteredAssets
    .filter((asset) => asset.category !== "Lesson Learned")
    .slice(0, 8);

  const mostReusedAssets = useMemo(() => {
    const sorted = [...filteredAssets].sort((a, b) => b.reuseCount - a.reuseCount);
    return sorted.slice(0, 6);
  }, [filteredAssets]);

  const lessonEntries = useMemo<LessonEntry[]>(() => {
    const baseLessons: LessonEntry[] = [
      {
        id: "lesson-1",
        category: "What Worked",
        summary: "Reusable intake checklist reduced scope creep for automation work.",
        project: "Ops Intake",
        impact: { cost: 1, time: 3, quality: 2 }
      },
      {
        id: "lesson-2",
        category: "Risk Mitigation",
        summary: "Vendor sign-off gated early to avoid late QA delays.",
        project: "Finance Ops",
        impact: { cost: 2, time: 3, quality: 2 }
      },
      {
        id: "lesson-3",
        category: "What Failed",
        summary: "Data refresh ownership unclear, reporting delayed by one sprint.",
        project: "Portfolio Planning",
        impact: { cost: 2, time: 3, quality: 1 }
      },
      {
        id: "lesson-4",
        category: "Cost Reality",
        summary: "Automation tuning required more mandays than planned.",
        project: "Quality Lab",
        impact: { cost: 3, time: 2, quality: 2 }
      }
    ];

    const derivedLessons = normalizedTasks.slice(0, 6).map((task, index) => {
      const seed = seedFromString(task.id + index);
      const category = lessonCategories[seed % lessonCategories.length];
      const summary =
        task.statusLabel === "COMPLETE"
          ? `Project ${task.projectLabel} delivered with reusable assets.`
          : task.statusLabel === "AT RISK"
            ? `Project ${task.projectLabel} needs earlier mitigation on dependencies.`
            : `Project ${task.projectLabel} captured a lesson on effort planning.`;
      return {
        id: `lesson-${task.id}`,
        category,
        summary,
        project: task.projectLabel,
        impact: {
          cost: (seed % 3) + 1,
          time: ((seed + 1) % 3) + 1,
          quality: ((seed + 2) % 3) + 1
        }
      };
    });

    const merged = [...derivedLessons, ...baseLessons];
    const unique = new Map<string, LessonEntry>();
    merged.forEach((lesson) => {
      if (!unique.has(lesson.id)) {
        unique.set(lesson.id, lesson);
      }
    });
    return Array.from(unique.values());
  }, [normalizedTasks]);

  const lessonsByCategory = useMemo(() => {
    return lessonCategories.map((category) => ({
      category,
      lessons: lessonEntries.filter((lesson) => lesson.category === category).slice(0, 3)
    }));
  }, [lessonEntries]);

  const impactProjects = useMemo(() => {
    const projects = new Set<string>();
    lessonEntries.forEach((lesson) => projects.add(lesson.project));
    return Array.from(projects).slice(0, 5);
  }, [lessonEntries]);

  const impactMatrix = useMemo(() => {
    return impactProjects.map((project) => {
      const seed = seedFromString(project);
      return {
        project,
        values: impactAreas.map((area, index) => {
          const value = ((seed + index * 3) % 4) + 1;
          return { area, value };
        })
      };
    });
  }, [impactProjects]);

  const automationAssets = filteredAssets.filter(
    (asset) => asset.category === "Automation" || asset.category === "AI Model"
  );

  const automationCatalog = useMemo<CatalogRow[]>(() => {
    return automationAssets.map((asset) => ({
      id: asset.id,
      name: asset.name,
      type: asset.category === "AI Model" ? "AI" : asset.technology,
      maturity: getMaturity(asset.rating),
      owner: asset.owner,
      reusePotential: getReusePotential(asset.reuseCount),
      roi: Math.min(180, 30 + asset.reuseCount * 6)
    }));
  }, [automationAssets]);

  const automationImpact = useMemo(() => {
    const mandaysSaved = automationAssets.reduce((sum, asset) => sum + asset.timeSaved, 0);
    const costReduction = mandaysSaved * costPerManday;
    const errorReduction = Math.min(40, automationAssets.length * 4 + totalReuse * 0.4);
    return { mandaysSaved, costReduction, errorReduction };
  }, [automationAssets, totalReuse]);

  const catalogSorted = useMemo(() => {
    return [...automationCatalog].sort((a, b) => b.roi - a.roi);
  }, [automationCatalog]);

  const selectedRecommendations = useMemo(() => {
    if (!selectedAsset) {
      return [];
    }
    return filteredAssets
      .filter(
        (asset) =>
          asset.id !== selectedAsset.id &&
          (asset.category === selectedAsset.category ||
            asset.technology === selectedAsset.technology ||
            asset.project === selectedAsset.project)
      )
      .slice(0, 4);
  }, [filteredAssets, selectedAsset]);

  const relatedResults = useMemo(() => {
    if (!searchTerm) {
      return filteredAssets.slice(0, 6);
    }
    return filteredAssets.slice(0, 10);
  }, [filteredAssets, searchTerm]);

  const handleResetFilters = () => {
    setRangeStartDays(180);
    setRangeEndDays(0);
    setSelectedCategories(categories);
    setSelectedWorkTypes(workTypes);
    setSelectedTechnologies(technologies);
    setSelectedProjects(projectOptions);
    setSelectedOwners(ownerOptions);
    setSearchTerm("");
  };

  const categorySummary = summarizeSelection(selectedCategories, categories, "All Categories");
  const workTypeSummary = summarizeSelection(selectedWorkTypes, workTypes, "All Work Types");
  const techSummary = summarizeSelection(selectedTechnologies, technologies, "All Technologies");
  const projectSummary = summarizeSelection(selectedProjects, projectOptions, "All Projects");
  const ownerSummary = summarizeSelection(selectedOwners, ownerOptions, "All Owners");

  const heroMeta = (
    <>
      <div className="hero-chip">Assets {totalAssets}</div>
      <div className="hero-chip">Reuse {totalReuse}</div>
      <div className="hero-chip">Time Saved {formatDays(totalTimeSaved)}d</div>
    </>
  );

  return (
    <>
      <Topbar
        title="Knowledge Hub"
        description="Reusable assets, lessons learned, and automation catalog for faster onboarding."
        meta={heroMeta}
      />

      {loading ? <section className="notice">Loading dashboard data...</section> : null}
      {error ? <section className="notice warning">Failed to load data - {error}</section> : null}

      <section className="global-filters sticky">
        <div className="filter-title-row">
          <div className="filter-title">Global Knowledge Filters</div>
          <button type="button" className="filter-reset" onClick={handleResetFilters}>
            Reset Filters
          </button>
        </div>
        <div className="global-filter-bar execution">
          <div className="filter-row primary execution">
            <div className="filter-group">
              <div className="filter-label">Category</div>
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
                      onClick={() => selectAllOptions(categories, setSelectedCategories)}
                    >
                      Select all
                    </button>
                  </div>
                  <div className="dropdown-list">
                    {categories.map((category) => (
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
              <div className="filter-label">Work Type</div>
              <div className="dropdown-row">
                <FilterDropdown
                  id="worktype"
                  label="Work Type"
                  summary={workTypeSummary}
                  openId={openDropdown}
                  onToggle={toggleDropdown}
                >
                  <div className="dropdown-actions">
                    <button
                      type="button"
                      className="dropdown-action"
                      onClick={() => selectAllOptions(workTypes, setSelectedWorkTypes)}
                    >
                      Select all
                    </button>
                  </div>
                  <div className="dropdown-list">
                    {workTypes.map((workType) => (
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
              <div className="filter-label">Technology</div>
              <div className="dropdown-row">
                <FilterDropdown
                  id="tech"
                  label="Technology"
                  summary={techSummary}
                  openId={openDropdown}
                  onToggle={toggleDropdown}
                >
                  <div className="dropdown-actions">
                    <button
                      type="button"
                      className="dropdown-action"
                      onClick={() => selectAllOptions(technologies, setSelectedTechnologies)}
                    >
                      Select all
                    </button>
                  </div>
                  <div className="dropdown-list">
                    {technologies.map((tech) => (
                      <label key={tech} className="dropdown-option">
                        <input
                          type="checkbox"
                          checked={selectedTechnologies.includes(tech)}
                          onChange={() => toggleSelection(tech, setSelectedTechnologies)}
                        />
                        <span className="option-label">{tech}</span>
                      </label>
                    ))}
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
              <div className="filter-label">Owner</div>
              <div className="dropdown-row">
                <FilterDropdown
                  id="owner"
                  label="Owner"
                  summary={ownerSummary}
                  openId={openDropdown}
                  onToggle={toggleDropdown}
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
                  <div className="dropdown-list">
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
          </div>
          <div className="filter-row secondary">
            <div className="filter-group search-group">
              <div className="filter-label">Search</div>
              <div className="search-field">
                <input
                  type="text"
                  className="search-input"
                  placeholder="Search assets, tags, or projects"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                />
              </div>
            </div>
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
          <div className="kpi-strip-icon">Assets</div>
          <div>
            <div className="kpi-strip-value">{totalAssets}</div>
            <div className="kpi-strip-label">Total Assets</div>
          </div>
        </div>
        <div className="card kpi-strip-card">
          <div className="kpi-strip-icon">Reuse</div>
          <div>
            <div className="kpi-strip-value">{totalReuse}</div>
            <div className="kpi-strip-label">Reuse Count</div>
          </div>
        </div>
        <div className="card kpi-strip-card">
          <div className="kpi-strip-icon">Time</div>
          <div>
            <div className="kpi-strip-value">{formatDays(avgTimeSaved)}d</div>
            <div className="kpi-strip-label">Avg Time Saved</div>
          </div>
        </div>
        <div className="card kpi-strip-card">
          <div className="kpi-strip-icon">Top</div>
          <div>
            <div className="kpi-strip-value">{topRatedAssets}</div>
            <div className="kpi-strip-label">Top Rated Assets</div>
          </div>
        </div>
        <div className="card kpi-strip-card">
          <div className="kpi-strip-icon">Coverage</div>
          <div>
            <div className="kpi-strip-value">{coverageScore}%</div>
            <div className="kpi-strip-label">Coverage Score</div>
          </div>
        </div>
      </section>

      <section className="zone">
        <div className="zone-header">
          <div>
            <div className="zone-eyebrow">Quick Wins</div>
            <h2>Reusable Assets & Templates</h2>
            <p className="zone-sub">Quick access to reusable templates and kits.</p>
          </div>
        </div>
        <div className="portfolio-grid">
          <div className="card">
            <div className="card-title">Reusable Templates Gallery</div>
            {reusableAssets.length === 0 ? (
              <div className="empty-state">No assets for the current filters.</div>
            ) : (
              <div className="asset-grid">
                {reusableAssets.map((asset) => {
                  const isActive = asset.id === selectedAssetId;
                  return (
                    <button
                      key={asset.id}
                      type="button"
                      className={`card asset-card ${isActive ? "active" : ""}`}
                      onClick={() => setSelectedAssetId(asset.id)}
                    >
                      <div className="asset-header">
                        <div>
                          <div className="asset-type">{asset.category}</div>
                          <div className="asset-title">{asset.name}</div>
                        </div>
                        <div className="asset-rating">{asset.rating.toFixed(1)}</div>
                      </div>
                      <div className="asset-meta">
                        <span>{asset.workType}</span>
                        <span>{asset.technology}</span>
                      </div>
                      <div className="asset-footer">
                        <span className="asset-stat">Reuse {asset.reuseCount}</span>
                        <span className="asset-stat">Updated {formatShortDate(asset.lastUpdated)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <div className="card">
            <div className="card-title">Most Reused Assets</div>
            {mostReusedAssets.length === 0 ? (
              <div className="empty-state">No reuse data for selected filters.</div>
            ) : (
              <div className="list">
                {mostReusedAssets.map((asset) => (
                  <div key={asset.id} className="bar-row">
                    <span className="bar-name">{asset.name}</span>
                    <div className="progress-track compact">
                      <span style={{ width: `${Math.min((asset.reuseCount / 16) * 100, 100)}%` }} />
                    </div>
                    <span className="bar-count">
                      {asset.reuseCount}x | {formatDays(asset.timeSaved)}d
                    </span>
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
            <div className="zone-eyebrow">Lessons</div>
            <h2>Project Lessons Learned</h2>
            <p className="zone-sub">Capture what worked, what failed, and key mitigation notes.</p>
          </div>
        </div>
        <div className="portfolio-grid">
          <div className="card">
            <div className="card-title">Lessons Learned by Category</div>
            <div className="lesson-grid">
              {lessonsByCategory.map((group) => (
                <div key={group.category} className="lesson-group">
                  <div className="lesson-category">{group.category}</div>
                  <div className="lesson-list">
                    {group.lessons.map((lesson) => (
                      <div key={lesson.id} className="lesson-item">
                        <div className="lesson-summary">{lesson.summary}</div>
                        <div className="lesson-meta">{lesson.project}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="card-title">Lessons Impact Map</div>
            <div className="knowledge-heatmap">
              <div className="knowledge-heatmap-header">Project</div>
              {impactAreas.map((area) => (
                <div key={area} className="knowledge-heatmap-header">
                  {area}
                </div>
              ))}
              {impactMatrix.map((row) => (
                <div key={row.project} className="knowledge-heatmap-row">
                  <div className="knowledge-heatmap-label">{row.project}</div>
                  {row.values.map((cell) => (
                    <div key={cell.area} className={`knowledge-heatmap-cell level-${cell.value}`}>
                      {cell.value}
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <div className="table-note">Higher levels indicate stronger impact on the area.</div>
          </div>
        </div>
      </section>

      <section className="zone">
        <div className="zone-header">
          <div>
            <div className="zone-eyebrow">Automation Catalog</div>
            <h2>Automation and AI Catalog</h2>
            <p className="zone-sub">Inventory automation assets and quantify business impact.</p>
          </div>
        </div>
        <div className="portfolio-grid">
          <div className="card table-card knowledge-table">
            <div className="table-row table-header">
              <span>Name</span>
              <span>Type</span>
              <span>Maturity</span>
              <span>Owner</span>
              <span>Reuse Potential</span>
              <span>ROI Est</span>
            </div>
            {catalogSorted.length === 0 ? (
              <div className="table-empty">No automation catalog data.</div>
            ) : (
              catalogSorted.map((row) => (
                <div key={row.id} className="table-row">
                  <span className="table-title">{row.name}</span>
                  <span>{row.type}</span>
                  <span className={`status-badge ${row.maturity === "Prod" ? "active" : "not-started"}`}>
                    {row.maturity}
                  </span>
                  <span>{row.owner}</span>
                  <span className={`pill ${row.reusePotential.toLowerCase()}`}>
                    <span className="pill-dot" />
                    {row.reusePotential}
                  </span>
                  <span>{row.roi}%</span>
                </div>
              ))
            )}
          </div>
          <div className="card">
            <div className="card-title">Automation Impact Summary</div>
            <div className="efficiency-grid">
              <div className="efficiency-card">
                <div className="efficiency-value">{formatDays(automationImpact.mandaysSaved)}d</div>
                <div className="efficiency-label">Mandays Saved</div>
              </div>
              <div className="efficiency-card">
                <div className="efficiency-value">{formatCurrency(automationImpact.costReduction)}</div>
                <div className="efficiency-label">Cost Reduction</div>
              </div>
              <div className="efficiency-card">
                <div className="efficiency-value">{Math.round(automationImpact.errorReduction)}%</div>
                <div className="efficiency-label">Error Reduction</div>
              </div>
            </div>
            <div className="table-note">Impact estimates based on reuse and manday savings.</div>
          </div>
        </div>
      </section>

      <section className="zone">
        <div className="zone-header">
          <div>
            <div className="zone-eyebrow">Deep Dive</div>
            <h2>Knowledge Detail and Search</h2>
            <p className="zone-sub">Search, drill down, and recommend similar assets.</p>
          </div>
        </div>
        <div className="portfolio-grid">
          <div className="card knowledge-detail">
            <div className="card-title">Knowledge Detail</div>
            {selectedAsset ? (
              <>
                <div className="detail-header">
                  <div>
                    <div className="asset-type">{selectedAsset.category}</div>
                    <div className="asset-title">{selectedAsset.name}</div>
                  </div>
                  <div className="asset-rating">{selectedAsset.rating.toFixed(1)}</div>
                </div>
                <div className="detail-badges">
                  <span className="chip active">{selectedAsset.workType}</span>
                  <span className="chip">{selectedAsset.technology}</span>
                  <span className="chip soft">{selectedAsset.project}</span>
                </div>
                <div className="detail-section">
                  <div className="detail-label">Description</div>
                  <div className="detail-text">{selectedAsset.description}</div>
                </div>
                <div className="detail-grid">
                  <div className="detail-section">
                    <div className="detail-label">Use Cases</div>
                    <div className="detail-list">
                      {selectedAsset.useCases.map((item) => (
                        <span key={item}>{item}</span>
                      ))}
                    </div>
                  </div>
                  <div className="detail-section">
                    <div className="detail-label">Dependencies</div>
                    <div className="detail-list">
                      {selectedAsset.dependencies.map((item) => (
                        <span key={item}>{item}</span>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="detail-section">
                  <div className="detail-label">Related Assets</div>
                  <div className="related-list">
                    {selectedAsset.related.map((item) => (
                      <span key={item} className="chip">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="empty-state">Select an asset to see details.</div>
            )}
          </div>
          <div className="card">
            <div className="card-title">Smart Search Results</div>
            <div className="search-list">
              {relatedResults.length === 0 ? (
                <div className="empty-state">No assets match the search.</div>
              ) : (
                relatedResults.map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    className={`search-item ${asset.id === selectedAssetId ? "active" : ""}`}
                    onClick={() => setSelectedAssetId(asset.id)}
                  >
                    <div className="search-item-title">{asset.name}</div>
                    <div className="search-item-meta">
                      {asset.category} | {asset.project} | {asset.owner}
                    </div>
                  </button>
                ))
              )}
            </div>
            <div className="detail-section">
              <div className="detail-label">Recommended Similar Assets</div>
              <div className="suggestion-list">
                {selectedRecommendations.length === 0 ? (
                  <span className="empty-state">No suggestions for the current selection.</span>
                ) : (
                  selectedRecommendations.map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      className="suggestion-chip"
                      onClick={() => setSelectedAssetId(asset.id)}
                    >
                      {asset.name}
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

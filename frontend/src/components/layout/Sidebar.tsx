import type { Dispatch, SetStateAction } from "react";

export type DashboardMenuItem = {
  id: string;
  label: string;
  icon: string;
  optional?: boolean;
};

type SidebarProps = {
  activeId: string;
  onNavigate: Dispatch<SetStateAction<string>>;
};

const menuItems: DashboardMenuItem[] = [
  { id: "executive", label: "Executive Pulse", icon: "📊" },
  { id: "execution", label: "Execution & Delivery", icon: "⚙️" },
  { id: "mandays", label: "Mandays & Capacity", icon: "👥" },
  { id: "cost", label: "Cost & ROI", icon: "💰" },
  { id: "risk", label: "Risk & Dependency", icon: "⚠️" },
  { id: "portfolio", label: "Portfolio & Strategy", icon: "🗺️" },
  { id: "knowledge", label: "Knowledge Hub", icon: "📚", optional: true }
];

const footerItems: DashboardMenuItem[] = [
  { id: "holidays", label: "Holiday & Leave", icon: "🗓️" }
];

const comingSoonReports = new Set(["cost", "risk", "portfolio", "knowledge"]);

export default function Sidebar({ activeId, onNavigate }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-title">ClickUp Pulseboard</div>
        <div className="sidebar-subtitle">Dashboards</div>
      </div>
      <nav className="sidebar-menu" aria-label="Dashboard menu">
        {menuItems.map((item) => {
          const isDisabled = comingSoonReports.has(item.id);
          return (
            <button
              key={item.id}
              type="button"
              className={`sidebar-item ${activeId === item.id ? "active" : ""} ${isDisabled ? "disabled" : ""}`.trim()}
              onClick={() => {
                if (isDisabled) {
                  console.error("Report is Coming Soon.");
                  window.alert("Report is Coming Soon.");
                  return;
                }
                onNavigate(item.id);
              }}
              aria-pressed={activeId === item.id}
              aria-disabled={isDisabled}
            >
              <span className="sidebar-icon" aria-hidden="true">
                {item.icon}
              </span>
              <span className="sidebar-label">{item.label}</span>
              {item.optional ? <span className="sidebar-tag">Optional</span> : null}
            </button>
          );
        })}
      </nav>
      <nav className="sidebar-menu sidebar-footer" aria-label="Administration menu">
        {footerItems.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`sidebar-item ${activeId === item.id ? "active" : ""}`.trim()}
            onClick={() => onNavigate(item.id)}
            aria-pressed={activeId === item.id}
          >
            <span className="sidebar-icon" aria-hidden="true">
              {item.icon}
            </span>
            <span className="sidebar-label">{item.label}</span>
            {item.optional ? <span className="sidebar-tag">Optional</span> : null}
          </button>
        ))}
      </nav>
    </aside>
  );
}

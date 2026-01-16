import { useMemo, useState } from "react";
import type { FormEvent } from "react";

import Topbar from "../components/layout/Topbar";
import { createHoliday } from "../api/holidays.api";
import { useDashboardData } from "../hooks/useDashboardData";
import { useHolidayData } from "../hooks/useHolidayData";
import type { HolidayScope, HolidayType } from "../types/holiday";

const holidayTypes: HolidayType[] = [
  "Company Holiday",
  "Sick Leave",
  "Vacation Leave",
  "Other Leave"
];

const scopeOptions: { value: HolidayScope; label: string }[] = [
  { value: "all", label: "All Employees" },
  { value: "assignee", label: "Specific Employee" }
];

const formatTimestamp = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
};

export default function Holidays() {
  const { data: dashboardData } = useDashboardData();
  const { holidays, loading, error, refresh } = useHolidayData();
  const [date, setDate] = useState("");
  const [type, setType] = useState<HolidayType>(holidayTypes[0]);
  const [scope, setScope] = useState<HolidayScope>("all");
  const [assignee, setAssignee] = useState("");
  const [notes, setNotes] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const assigneeOptions = useMemo(() => {
    const set = new Set<string>();
    dashboardData?.tasks.forEach((task) => {
      task.assignees.forEach((item) => {
        if (item.name) {
          set.add(item.name);
        }
      });
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [dashboardData]);

  const showAssignee = scope === "assignee";
  const canSubmit =
    date.trim() &&
    type.trim() &&
    (!showAssignee || assignee.trim());

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!date.trim()) {
      setSubmitError("Please select a date.");
      return;
    }
    if (showAssignee && !assignee.trim()) {
      setSubmitError("Please select an employee.");
      return;
    }

    setSubmitError(null);
    setSaving(true);
    try {
      await createHoliday({
        date: date.trim(),
        type,
        scope,
        assigneeName: showAssignee ? assignee.trim() : null,
        notes: notes.trim() || null
      });
      setDate("");
      setType(holidayTypes[0]);
      setScope("all");
      setAssignee("");
      setNotes("");
      refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save holiday.";
      setSubmitError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Topbar
        title="Holiday & Leave"
        description="Maintain company holidays and individual leave days for accurate manday capacity."
      />

      <section className="zone">
        <div className="zone-header">
          <div>
            <div className="zone-eyebrow">Administration</div>
            <h2>Holiday Calendar</h2>
            <p className="zone-sub">Add holidays, sick leave, vacation, and other leave entries.</p>
          </div>
        </div>
        <div className="holiday-grid">
          <div className="card holiday-card">
            <div className="card-title">New Holiday Entry</div>
            <form className="holiday-form" onSubmit={handleSubmit}>
              <label className="holiday-field">
                <span>Date</span>
                <input
                  type="date"
                  className="holiday-input"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                />
              </label>
              <label className="holiday-field">
                <span>Holiday Type</span>
                <select
                  className="holiday-input"
                  value={type}
                  onChange={(event) => setType(event.target.value as HolidayType)}
                >
                  {holidayTypes.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
              <label className="holiday-field">
                <span>Scope</span>
                <select
                  className="holiday-input"
                  value={scope}
                  onChange={(event) => setScope(event.target.value as HolidayScope)}
                >
                  {scopeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              {showAssignee ? (
                <label className="holiday-field">
                  <span>Employee</span>
                  {assigneeOptions.length > 0 ? (
                    <select
                      className="holiday-input"
                      value={assignee}
                      onChange={(event) => setAssignee(event.target.value)}
                    >
                      <option value="">Select employee</option>
                      {assigneeOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      className="holiday-input"
                      placeholder="Employee name"
                      value={assignee}
                      onChange={(event) => setAssignee(event.target.value)}
                    />
                  )}
                </label>
              ) : null}
              <label className="holiday-field">
                <span>Notes (optional)</span>
                <textarea
                  className="holiday-input holiday-textarea"
                  rows={3}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                />
              </label>
              {submitError ? <div className="holiday-error">{submitError}</div> : null}
              <div className="holiday-actions">
                <button type="submit" className="holiday-submit" disabled={!canSubmit || saving}>
                  {saving ? "Saving..." : "Save Holiday"}
                </button>
              </div>
            </form>
          </div>

          <div className="card holiday-card">
            <div className="card-title">Preview</div>
            {loading ? <div className="empty-state">Loading holidays...</div> : null}
            {error ? <div className="empty-state">Failed to load holidays · {error}</div> : null}
            {!loading && holidays.length === 0 ? (
              <div className="empty-state">No holidays recorded yet.</div>
            ) : null}
            {holidays.length > 0 ? (
              <div className="holiday-table">
                <div className="holiday-row holiday-header">
                  <span>Date</span>
                  <span>Type</span>
                  <span>Scope</span>
                  <span>Employee</span>
                  <span>Notes</span>
                  <span>Created</span>
                </div>
                {holidays.map((holiday) => (
                  <div key={holiday.id} className="holiday-row">
                    <span>{holiday.date}</span>
                    <span>{holiday.type}</span>
                    <span>{holiday.scope === "all" ? "All" : "Individual"}</span>
                    <span>{holiday.scope === "all" ? "-" : holiday.assigneeName ?? "-"}</span>
                    <span className="holiday-notes">{holiday.notes || "-"}</span>
                    <span>{formatTimestamp(holiday.createdAt)}</span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}

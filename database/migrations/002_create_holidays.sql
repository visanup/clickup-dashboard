CREATE TABLE IF NOT EXISTS core.holidays (
  id BIGSERIAL PRIMARY KEY,
  holiday_date DATE NOT NULL,
  holiday_type TEXT NOT NULL,
  scope TEXT NOT NULL,
  assignee_name TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS core_holidays_date_idx ON core.holidays (holiday_date);
CREATE INDEX IF NOT EXISTS core_holidays_scope_idx ON core.holidays (scope);
CREATE INDEX IF NOT EXISTS core_holidays_assignee_idx ON core.holidays (assignee_name);

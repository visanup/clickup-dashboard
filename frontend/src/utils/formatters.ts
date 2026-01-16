export const formatShortDate = (timestamp: number) => {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit" }).format(
    new Date(timestamp)
  );
};

export const formatDateInput = (timestamp: number) => {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const formatLongDate = (timestamp: number | null) => {
  if (!timestamp) {
    return "—";
  }
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit"
  }).format(new Date(timestamp));
};

export const formatHours = (value: number) => {
  if (!Number.isFinite(value) || value <= 0) {
    return "0.0";
  }
  return value.toFixed(1);
};

export const formatDays = (value: number) => {
  if (!Number.isFinite(value) || value <= 0) {
    return "0.0";
  }
  return value.toFixed(1);
};

export const formatMandays = (hours: number) => {
  if (!Number.isFinite(hours) || hours <= 0) {
    return "0.0";
  }
  return (hours / 8).toFixed(1);
};

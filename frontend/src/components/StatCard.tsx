type StatCardProps = {
  label: string;
  value: string | number;
  hint?: string;
  accent?: "primary" | "warning" | "neutral";
  delay?: number;
};

const accentClass = {
  primary: "stat-card primary",
  warning: "stat-card warning",
  neutral: "stat-card"
};

export default function StatCard({ label, value, hint, accent = "neutral", delay = 0 }: StatCardProps) {
  return (
    <div className={`${accentClass[accent]} reveal`} style={{ animationDelay: `${delay}s` }}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {hint ? <div className="stat-hint">{hint}</div> : null}
    </div>
  );
}

type StatusBarProps = {
  name: string;
  count: number;
  total: number;
  delay?: number;
};

export default function StatusBar({ name, count, total, delay = 0 }: StatusBarProps) {
  const percent = total > 0 ? Math.round((count / total) * 100) : 0;

  return (
    <div className="status-row reveal" style={{ animationDelay: `${delay}s` }}>
      <div className="status-info">
        <span className="status-name">{name}</span>
        <span className="status-count">{count}</span>
      </div>
      <div className="status-meter">
        <span style={{ width: `${percent}%` }} />
      </div>
      <div className="status-percent">{percent}%</div>
    </div>
  );
}

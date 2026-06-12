import { classNames } from "../lib/formatUtils";

export function MetricStrip({ items }: { items: Array<{ label: string; value: string | number; tone?: string }> }) {
  return (
    <div className="metric-strip">
      {items.map((item) => (
        <div className={classNames("metric-chip", item.tone && `metric-${item.tone}`)} key={item.label}>
          <span>{item.label}</span>
          <strong>{item.value}</strong>
        </div>
      ))}
    </div>
  );
}


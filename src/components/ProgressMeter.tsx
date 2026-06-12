import { classNames } from "../lib/formatUtils";

export function ProgressMeter({ value, tone = "green" }: { value: number; tone?: string }) {
  return (
    <div className={classNames("progress-track", `progress-${tone}`)}>
      <span style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}


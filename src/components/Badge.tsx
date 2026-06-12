import { classNames } from "../lib/formatUtils";

export function Badge({ value, tone = "neutral" }: { value: string | number; tone?: string }) {
  return <span className={classNames("badge", `badge-${tone.toLowerCase().replace(/\s+/g, "-")}`)}>{value}</span>;
}


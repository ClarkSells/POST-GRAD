import type * as React from "react";
import { classNames } from "../lib/formatUtils";

export function SignalCard({
  eyebrow,
  title,
  detail,
  tone = "neutral",
  children
}: {
  eyebrow: string;
  title: string;
  detail: string;
  tone?: string;
  children?: React.ReactNode;
}) {
  return (
    <article className={classNames("signal-card", `signal-${tone}`)}>
      <span className="eyebrow">{eyebrow}</span>
      <strong>{title}</strong>
      <p>{detail}</p>
      {children}
    </article>
  );
}


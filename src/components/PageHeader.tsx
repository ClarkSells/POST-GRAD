import type * as React from "react";

export function PageHeader({
  eyebrow,
  title,
  detail,
  actions
}: {
  eyebrow: string;
  title: string;
  detail?: string;
  actions?: React.ReactNode;
}) {
  return (
    <section className="page-header">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        {detail ? <p>{detail}</p> : null}
      </div>
      {actions ? <div className="header-actions">{actions}</div> : null}
    </section>
  );
}


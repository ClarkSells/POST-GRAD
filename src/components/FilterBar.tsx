import type * as React from "react";

export function FilterBar({
  query,
  onQuery,
  children,
  placeholder = "Search records"
}: {
  query: string;
  onQuery: (value: string) => void;
  children?: React.ReactNode;
  placeholder?: string;
}) {
  return (
    <div className="filters">
      <input value={query} onChange={(event) => onQuery(event.target.value)} placeholder={placeholder} />
      {children}
    </div>
  );
}


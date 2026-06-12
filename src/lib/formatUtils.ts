export function classNames(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}


export function textValue(value: unknown) {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}


export function includesQuery(values: unknown[], query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return true;
  }
  return values.some((value) => textValue(value).toLowerCase().includes(normalized));
}


export function compactNumber(value: number) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(value);
}


export function percentOf(actual: number, goal: number) {
  if (goal <= 0) {
    return 100;
  }
  return Math.min(100, Math.max(0, Math.round((actual / goal) * 100)));
}


export function relationshipTone(score: number) {
  if (score >= 5) {
    return "gold";
  }
  if (score >= 4) {
    return "green";
  }
  if (score >= 3) {
    return "blue";
  }
  return "neutral";
}


export function priorityTone(priority: string) {
  if (priority === "Critical") {
    return "critical";
  }
  if (priority === "High") {
    return "high";
  }
  if (priority === "A") {
    return "gold";
  }
  if (priority === "B") {
    return "blue";
  }
  return "neutral";
}


export function statusTone(status: string) {
  if (["Offer", "Final Round"].includes(status)) {
    return "gold";
  }
  if (["Interviewing", "Second Round", "First Round"].includes(status)) {
    return "green";
  }
  if (["Applied", "Phone Screen", "Target", "Networked"].includes(status)) {
    return "blue";
  }
  if (["Need Referral", "Follow-Up Needed"].includes(status)) {
    return "orange";
  }
  if (["Rejected", "Canceled"].includes(status)) {
    return "red";
  }
  return "neutral";
}


export type DueTone = "overdue" | "today" | "upcoming" | "none";

export function compareIsoDates(left: string, right: string) {
  if (left < right) {
    return -1;
  }
  if (left > right) {
    return 1;
  }
  return 0;
}

export function getDueTone(dueDate: string | null, todayIso: string): DueTone {
  if (!dueDate) {
    return "none";
  }
  const comparison = compareIsoDates(dueDate, todayIso);
  if (comparison < 0) {
    return "overdue";
  }
  if (comparison === 0) {
    return "today";
  }
  return "upcoming";
}

export function isDueOnOrBefore(dueDate: string | null, todayIso: string) {
  const tone = getDueTone(dueDate, todayIso);
  return tone === "overdue" || tone === "today";
}

export function isOpenPipelineStatus(status: string) {
  return !["Offer", "Rejected", "Paused"].includes(status);
}

export function priorityRank(priority: string) {
  switch (priority) {
    case "Critical":
      return 0;
    case "High":
      return 1;
    case "Medium":
      return 2;
    case "Low":
      return 3;
    default:
      return 4;
  }
}

export function dueRank(dueDate: string | null, todayIso: string) {
  const tone = getDueTone(dueDate, todayIso);
  switch (tone) {
    case "overdue":
      return 0;
    case "today":
      return 1;
    case "upcoming":
      return 2;
    default:
      return 3;
  }
}

export function compareCommandItems(
  left: { due_date: string | null; priority: string },
  right: { due_date: string | null; priority: string },
  todayIso: string
) {
  const dueDelta = dueRank(left.due_date, todayIso) - dueRank(right.due_date, todayIso);
  if (dueDelta !== 0) {
    return dueDelta;
  }

  const priorityDelta = priorityRank(left.priority) - priorityRank(right.priority);
  if (priorityDelta !== 0) {
    return priorityDelta;
  }

  return (left.due_date ?? "9999-12-31").localeCompare(right.due_date ?? "9999-12-31");
}

export function nextTouchLabel(nextTouchDate: string | null, todayIso: string) {
  const tone = getDueTone(nextTouchDate, todayIso);
  if (tone === "overdue") {
    return "Stale";
  }
  if (tone === "today") {
    return "Touch today";
  }
  if (tone === "upcoming") {
    return "Scheduled";
  }
  return "No next touch";
}

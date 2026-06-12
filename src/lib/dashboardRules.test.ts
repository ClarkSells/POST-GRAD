import { describe, expect, it } from "vitest";
import { compareCommandItems, dueRank, getDueTone, isDueOnOrBefore, isOpenPipelineStatus, nextTouchLabel, priorityRank } from "./dashboardRules";

describe("dashboard rules", () => {
  it("classifies due dates against today", () => {
    expect(getDueTone("2026-06-10", "2026-06-11")).toBe("overdue");
    expect(getDueTone("2026-06-11", "2026-06-11")).toBe("today");
    expect(getDueTone("2026-06-12", "2026-06-11")).toBe("upcoming");
    expect(getDueTone(null, "2026-06-11")).toBe("none");
  });

  it("orders task priorities", () => {
    expect(priorityRank("Critical")).toBeLessThan(priorityRank("High"));
    expect(priorityRank("High")).toBeLessThan(priorityRank("Medium"));
    expect(priorityRank("Medium")).toBeLessThan(priorityRank("Low"));
  });

  it("orders command items by due pressure before priority", () => {
    const items = [
      { due_date: "2026-06-13", priority: "Critical", title: "future critical" },
      { due_date: "2026-06-11", priority: "Medium", title: "today medium" },
      { due_date: "2026-06-10", priority: "Low", title: "overdue low" },
      { due_date: null, priority: "Critical", title: "undated critical" }
    ];

    const ordered = items.sort((left, right) => compareCommandItems(left, right, "2026-06-11"));
    expect(ordered.map((item) => item.title)).toEqual([
      "overdue low",
      "today medium",
      "future critical",
      "undated critical"
    ]);
  });

  it("labels next-touch state for relationship discipline", () => {
    expect(dueRank("2026-06-10", "2026-06-11")).toBe(0);
    expect(nextTouchLabel("2026-06-10", "2026-06-11")).toBe("Stale");
    expect(nextTouchLabel("2026-06-11", "2026-06-11")).toBe("Touch today");
    expect(nextTouchLabel(null, "2026-06-11")).toBe("No next touch");
  });

  it("identifies due-now work for command-center counts", () => {
    expect(isDueOnOrBefore("2026-06-10", "2026-06-11")).toBe(true);
    expect(isDueOnOrBefore("2026-06-11", "2026-06-11")).toBe(true);
    expect(isDueOnOrBefore("2026-06-12", "2026-06-11")).toBe(false);
    expect(isDueOnOrBefore(null, "2026-06-11")).toBe(false);
  });

  it("keeps active pipeline counts separate from closed outcomes", () => {
    expect(isOpenPipelineStatus("Saved")).toBe(true);
    expect(isOpenPipelineStatus("Phone Screen")).toBe(true);
    expect(isOpenPipelineStatus("Offer")).toBe(false);
    expect(isOpenPipelineStatus("Rejected")).toBe(false);
    expect(isOpenPipelineStatus("Paused")).toBe(false);
  });
});

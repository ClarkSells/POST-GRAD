import type { PageKey } from "../types";

export const navigation: Array<{ key: PageKey; label: string; eyebrow: string }> = [
  { key: "mission", label: "Mission Control", eyebrow: "Daily moves" },
  { key: "companies", label: "Company Bank", eyebrow: "Target bank" },
  { key: "roleTargets", label: "Role Targets", eyebrow: "Target lanes" },
  { key: "applications", label: "Application Pipeline", eyebrow: "Pipeline" },
  { key: "contacts", label: "Networking CRM", eyebrow: "Network" },
  { key: "followups", label: "Follow-Up Command", eyebrow: "Due queue" },
  { key: "resume", label: "Resume & Interview", eyebrow: "Proof" },
  { key: "weekly", label: "Weekly Game Plan", eyebrow: "Execution" },
  { key: "exports", label: "Obsidian Export", eyebrow: "Markdown" },
  { key: "settings", label: "Settings", eyebrow: "Local paths" }
];

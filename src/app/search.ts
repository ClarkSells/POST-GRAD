import type { AppDataSnapshot } from "../types";
import type { SearchSelection } from "./appTypes";
import { includesQuery } from "../lib/formatUtils";

export function selectedFromSearch(data: AppDataSnapshot | null, query: string): SearchSelection[] {
  if (!data || !query.trim()) return [];
  const results: SearchSelection[] = [];
  for (const company of data.companies.filter((item) => includesQuery([item.name, item.category, item.role_lanes], query)).slice(0, 3)) {
    results.push({ kind: "company", id: company.id });
  }
  for (const roleTarget of data.roleTargets.filter((item) => includesQuery([item.title, item.lane, item.targetCompanyName], query)).slice(0, 3)) {
    results.push({ kind: "roleTarget", id: roleTarget.id });
  }
  for (const contact of data.contacts.filter((item) => includesQuery([item.name, item.companyName, item.title], query)).slice(0, 3)) {
    results.push({ kind: "contact", id: contact.id });
  }
  for (const application of data.applications.filter((item) => includesQuery([item.role_title, item.companyName, item.role_lane], query)).slice(0, 3)) {
    results.push({ kind: "application", id: application.id });
  }
  return results.slice(0, 6);
}


import type { AppDataSnapshot } from "../types";

export function companyById(data: AppDataSnapshot | null, id: string | null | undefined) {
  return data?.companies.find((company) => company.id === id) ?? null;
}


export function contactById(data: AppDataSnapshot | null, id: string | null | undefined) {
  return data?.contacts.find((contact) => contact.id === id) ?? null;
}


export function applicationById(data: AppDataSnapshot | null, id: string | null | undefined) {
  return data?.applications.find((application) => application.id === id) ?? null;
}


export function roleTargetById(data: AppDataSnapshot | null, id: string | null | undefined) {
  return data?.roleTargets.find((roleTarget) => roleTarget.id === id) ?? null;
}


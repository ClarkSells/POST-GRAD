import type {
  AppDataSnapshot,
  Company,
  Contact,
  Application,
  DashboardSummary,
  EntityPayload,
  HealthCheck,
  Interaction,
  RoleTarget,
  SettingsSnapshot,
  Task
} from "./types";

declare global {
  interface Window {
    postgrad?: {
      health: {
        check: () => Promise<HealthCheck>;
      };
      dashboard: {
        getSummary: () => Promise<DashboardSummary>;
      };
      data: {
        getSnapshot: () => Promise<AppDataSnapshot>;
      };
      companies: {
        list: () => Promise<Company[]>;
        create: (payload: EntityPayload) => Promise<Company>;
        update: (id: string, payload: EntityPayload) => Promise<Company>;
        delete: (id: string) => Promise<{ ok: true }>;
      };
      roleTargets: {
        list: () => Promise<RoleTarget[]>;
        create: (payload: EntityPayload) => Promise<RoleTarget>;
        update: (id: string, payload: EntityPayload) => Promise<RoleTarget>;
        delete: (id: string) => Promise<{ ok: true }>;
      };
      contacts: {
        list: () => Promise<Contact[]>;
        create: (payload: EntityPayload) => Promise<Contact>;
        update: (id: string, payload: EntityPayload) => Promise<Contact>;
        delete: (id: string) => Promise<{ ok: true }>;
      };
      applications: {
        list: () => Promise<Application[]>;
        create: (payload: EntityPayload) => Promise<Application>;
        update: (id: string, payload: EntityPayload) => Promise<Application>;
        delete: (id: string) => Promise<{ ok: true }>;
      };
      tasks: {
        list: () => Promise<Task[]>;
        create: (payload: EntityPayload) => Promise<Task>;
        update: (id: string, payload: EntityPayload) => Promise<Task>;
        delete: (id: string) => Promise<{ ok: true }>;
      };
      interactions: {
        list: () => Promise<Interaction[]>;
        create: (payload: EntityPayload) => Promise<Interaction>;
        update: (id: string, payload: EntityPayload) => Promise<Interaction>;
        delete: (id: string) => Promise<{ ok: true }>;
      };
      settings: {
        update: (payload: EntityPayload) => Promise<SettingsSnapshot>;
        clearUserActivity: () => Promise<HealthCheck>;
        resetFreshStart: () => Promise<HealthCheck>;
      };
    };
  }
}

export {};

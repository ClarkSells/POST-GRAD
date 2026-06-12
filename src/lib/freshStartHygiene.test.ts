import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function readProjectFile(relativePath: string) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function functionBody(source: string, name: string) {
  const start = source.indexOf(`function ${name}`);
  expect(start).toBeGreaterThanOrEqual(0);
  const nextFunction = source.indexOf("\nfunction ", start + 1);
  return source.slice(start, nextFunction > start ? nextFunction : undefined);
}

describe("fresh-start data hygiene", () => {
  it("keeps the company bank and role targets seeded", () => {
    const databaseSource = readProjectFile("app/electron/services/database.ts");

    expect(databaseSource).toContain("canvasSeedCompanies");
    expect(databaseSource).toContain("canvasSeedRoleTargets");
    expect(databaseSource).toContain("seedCanvasTargetUniverse(database)");
    expect(functionBody(databaseSource, "seedIfEmpty")).toContain('id: "comp_cbre"');
  });

  it("does not seed user activity by default", () => {
    const databaseSource = readProjectFile("app/electron/services/database.ts");
    const seedBody = functionBody(databaseSource, "seedIfEmpty");
    const supportSeedBody = functionBody(databaseSource, "seedSupportTablesIfEmpty");

    expect(seedBody).not.toContain("INSERT INTO contacts");
    expect(seedBody).not.toContain("INSERT INTO applications");
    expect(seedBody).not.toContain("INSERT INTO tasks");
    expect(seedBody).not.toContain("INSERT INTO interactions");
    expect(supportSeedBody).not.toContain("INSERT INTO resume_versions");
    expect(supportSeedBody).not.toContain("INSERT INTO interview_stories");
  });

  it("keeps browser preview activity empty", () => {
    const apiSource = readProjectFile("src/api.ts");

    expect(apiSource).toContain("const previewContacts: Contact[] = [];");
    expect(apiSource).toContain("const previewApplications: Application[] = [];");
    expect(apiSource).toContain("const previewTasks: Task[] = [];");
    expect(apiSource).toContain("const previewInteractions: Interaction[] = [];");
  });

  it("exposes reset paths without sample activity CSVs", () => {
    const databaseSource = readProjectFile("app/electron/services/database.ts");
    const packageJson = readProjectFile("package.json");

    expect(databaseSource).toContain("export async function resetFreshStart");
    expect(databaseSource).toContain("export async function clearAllUserActivity");
    expect(packageJson).toContain('"reset:fresh"');
    expect(fs.existsSync(path.join(root, "data/sample-contacts.csv"))).toBe(false);
    expect(fs.existsSync(path.join(root, "data/sample-applications.csv"))).toBe(false);
  });
});

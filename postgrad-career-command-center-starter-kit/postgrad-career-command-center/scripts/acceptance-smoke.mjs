import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const requiredFiles = [
  "package.json",
  "index.html",
  "app/electron/main.ts",
  "app/electron/preload.cjs",
  "app/electron/services/database.ts",
  "src/main.tsx",
  "src/App.tsx",
  "src/styles.css",
  "README.md"
];

const failures = [];

for (const file of requiredFiles) {
  if (!fs.existsSync(path.join(root, file))) {
    failures.push(`Missing ${file}`);
  }
}

const packageJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
for (const script of ["dev", "build", "typecheck", "test", "acceptance"]) {
  if (!packageJson.scripts?.[script]) {
    failures.push(`Missing npm script: ${script}`);
  }
}

const mainSource = fs.readFileSync(path.join(root, "app/electron/main.ts"), "utf8");
for (const channel of [
  "data:get-snapshot",
  "companies:create",
  "role-targets:create",
  "contacts:create",
  "applications:create",
  "tasks:create",
  "interactions:create",
  "settings:update"
]) {
  if (!mainSource.includes(channel)) {
    failures.push(`Missing Phase 2 IPC channel: ${channel}`);
  }
}

const rendererSource = fs.readFileSync(path.join(root, "src/App.tsx"), "utf8");
for (const marker of [
  "Today&apos;s Career Moves",
  "Add Company",
  "Role Targets",
  "Add Role Target",
  "Add Application",
  "Add Contact",
  "Add Task",
  "Log Interaction",
  "Weekly Plan",
  "Export Preview"
]) {
  if (!rendererSource.includes(marker)) {
    failures.push(`Missing Phase 2 renderer marker: ${marker}`);
  }
}

const databaseSource = fs.readFileSync(path.join(root, "app/electron/services/database.ts"), "utf8");
for (const exportName of [
  "createCompany",
  "updateCompany",
  "deleteCompany",
  "createInteraction",
  "getDataSnapshot",
  "getWeeklyPlan"
]) {
  if (!databaseSource.includes(`export async function ${exportName}`)) {
    failures.push(`Missing database service export: ${exportName}`);
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log("Phase 2+ acceptance smoke passed.");

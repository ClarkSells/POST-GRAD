import { app, BrowserWindow, ipcMain } from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  clearAllUserActivity,
  createApplication,
  createCompany,
  createContact,
  createInteraction,
  createRoleTarget,
  createTask,
  deleteApplication,
  deleteCompany,
  deleteContact,
  deleteInteraction,
  deleteRoleTarget,
  deleteTask,
  getDataSnapshot,
  getDashboardSummary,
  getDatabaseHealth,
  listApplications,
  listCompanies,
  listContacts,
  listInteractions,
  listRoleTargets,
  listTasks,
  resetFreshStart,
  updateApplication,
  updateCompany,
  updateContact,
  updateInteraction,
  updateRoleTarget,
  updateSettings,
  updateTask
} from "./services/database.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow: BrowserWindow | null = null;

function registerIpcHandlers() {
  ipcMain.handle("health:check", async () => getDatabaseHealth());
  ipcMain.handle("dashboard:get-summary", async () => getDashboardSummary());
  ipcMain.handle("data:get-snapshot", async () => getDataSnapshot());

  ipcMain.handle("companies:list", async () => listCompanies());
  ipcMain.handle("companies:create", async (_event, payload) => createCompany(payload));
  ipcMain.handle("companies:update", async (_event, id, payload) => updateCompany(id, payload));
  ipcMain.handle("companies:delete", async (_event, id) => deleteCompany(id));

  ipcMain.handle("role-targets:list", async () => listRoleTargets());
  ipcMain.handle("role-targets:create", async (_event, payload) => createRoleTarget(payload));
  ipcMain.handle("role-targets:update", async (_event, id, payload) => updateRoleTarget(id, payload));
  ipcMain.handle("role-targets:delete", async (_event, id) => deleteRoleTarget(id));

  ipcMain.handle("contacts:list", async () => listContacts());
  ipcMain.handle("contacts:create", async (_event, payload) => createContact(payload));
  ipcMain.handle("contacts:update", async (_event, id, payload) => updateContact(id, payload));
  ipcMain.handle("contacts:delete", async (_event, id) => deleteContact(id));

  ipcMain.handle("applications:list", async () => listApplications());
  ipcMain.handle("applications:create", async (_event, payload) => createApplication(payload));
  ipcMain.handle("applications:update", async (_event, id, payload) => updateApplication(id, payload));
  ipcMain.handle("applications:delete", async (_event, id) => deleteApplication(id));

  ipcMain.handle("tasks:list", async () => listTasks());
  ipcMain.handle("tasks:create", async (_event, payload) => createTask(payload));
  ipcMain.handle("tasks:update", async (_event, id, payload) => updateTask(id, payload));
  ipcMain.handle("tasks:delete", async (_event, id) => deleteTask(id));

  ipcMain.handle("interactions:list", async () => listInteractions());
  ipcMain.handle("interactions:create", async (_event, payload) => createInteraction(payload));
  ipcMain.handle("interactions:update", async (_event, id, payload) => updateInteraction(id, payload));
  ipcMain.handle("interactions:delete", async (_event, id) => deleteInteraction(id));

  ipcMain.handle("settings:update", async (_event, payload) => updateSettings(payload));
  ipcMain.handle("settings:clear-user-activity", async () => clearAllUserActivity());
  ipcMain.handle("settings:reset-fresh-start", async () => resetFreshStart());
}

async function createWindow(options: { showOnReady?: boolean; openDevTools?: boolean } = {}) {
  const showOnReady = options.showOnReady ?? true;
  const openDevTools = options.openDevTools ?? Boolean(process.env.VITE_DEV_SERVER_URL);

  mainWindow = new BrowserWindow({
    width: 1360,
    height: 900,
    minWidth: 1120,
    minHeight: 720,
    title: "PostGradOS",
    backgroundColor: "#071016",
    show: false,
    webPreferences: {
      preload: path.join(process.cwd(), "app/electron/preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  mainWindow.once("ready-to-show", () => {
    if (showOnReady) {
      mainWindow?.show();
    }
  });

  const devServerUrl = process.env.VITE_DEV_SERVER_URL;
  if (devServerUrl) {
    await mainWindow.loadURL(devServerUrl);
    if (openDevTools) {
      mainWindow.webContents.openDevTools({ mode: "detach" });
    }
  } else {
    await mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  }
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new Error(message)), timeoutMs);
    })
  ]);
}

async function waitForRendererSmoke(window: BrowserWindow) {
  let lastState: unknown = null;

  for (let attempt = 0; attempt < 30; attempt += 1) {
    const state = await withTimeout(
      window.webContents.executeJavaScript(
        `({
          heading: document.querySelector('h1')?.textContent ?? '',
          hasCareerMoves: document.body.textContent?.includes("Today's Career Moves") ?? false,
          hasCompanyBank: document.body.textContent?.includes('Company Bank') ?? false
          ,
          hasPostgradApi: typeof window.postgrad !== 'undefined',
          bodyText: document.body.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 500) ?? ''
        })`
      ),
      1000,
      "Renderer JavaScript evaluation timed out."
    );
    lastState = state;

    if (state.heading === "Mission Control" && state.hasCareerMoves) {
      return state;
    }

    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  throw new Error(`Renderer smoke timed out before Mission Control rendered. Last state: ${JSON.stringify(lastState)}`);
}

app.whenReady().then(async () => {
  registerIpcHandlers();
  if (process.argv.includes("--smoke")) {
    const health = await getDatabaseHealth();
    console.log(JSON.stringify(health, null, 2));
    app.quit();
    return;
  }

  if (process.argv.includes("--reset-fresh")) {
    const health = await resetFreshStart();
    console.log(JSON.stringify(health, null, 2));
    app.quit();
    return;
  }

  if (process.argv.includes("--window-smoke")) {
    try {
      await withTimeout(createWindow({ showOnReady: false, openDevTools: false }), 15000, "Electron window load timed out.");
      if (!mainWindow) {
        throw new Error("Electron window was not created.");
      }
      const state = await waitForRendererSmoke(mainWindow);
      console.log(JSON.stringify(state, null, 2));
      mainWindow.destroy();
      app.exit(0);
    } catch (error) {
      console.error(error instanceof Error ? error.message : error);
      mainWindow?.destroy();
      app.exit(1);
    }
    return;
  }

  await createWindow();

  app.on("activate", async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

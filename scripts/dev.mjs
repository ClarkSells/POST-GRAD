import { spawn } from "node:child_process";
import process from "node:process";

const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
const devUrl = "http://127.0.0.1:5173";
const childProcesses = [];

function spawnTracked(command, args, options = {}) {
  const child = spawn(command, args, {
    stdio: "inherit",
    shell: false,
    ...options
  });
  childProcesses.push(child);
  return child;
}

function cleanup() {
  for (const child of childProcesses) {
    if (!child.killed) {
      child.kill();
    }
  }
}

async function waitForVite(url, timeoutMs = 30000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        return;
      }
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  throw new Error(`Timed out waiting for Vite at ${url}`);
}

process.on("SIGINT", () => {
  cleanup();
  process.exit(0);
});

process.on("SIGTERM", () => {
  cleanup();
  process.exit(0);
});

const vite = spawnTracked(npmCmd, ["run", "dev:renderer"]);

try {
  await waitForVite(devUrl);
  const electron = spawnTracked(npmCmd, ["run", "electron:dev"], {
    env: {
      ...process.env,
      VITE_DEV_SERVER_URL: devUrl
    }
  });

  electron.on("exit", (code) => {
    cleanup();
    process.exit(code ?? 0);
  });
} catch (error) {
  console.error(error);
  cleanup();
  process.exit(1);
}

vite.on("exit", (code) => {
  if (code !== 0) {
    cleanup();
    process.exit(code ?? 1);
  }
});

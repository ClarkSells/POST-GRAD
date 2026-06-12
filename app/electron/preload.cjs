const { contextBridge, ipcRenderer } = require("electron");

const api = {
  health: {
    check: () => ipcRenderer.invoke("health:check")
  },
  dashboard: {
    getSummary: () => ipcRenderer.invoke("dashboard:get-summary")
  },
  data: {
    getSnapshot: () => ipcRenderer.invoke("data:get-snapshot")
  },
  companies: {
    list: () => ipcRenderer.invoke("companies:list"),
    create: (payload) => ipcRenderer.invoke("companies:create", payload),
    update: (id, payload) => ipcRenderer.invoke("companies:update", id, payload),
    delete: (id) => ipcRenderer.invoke("companies:delete", id)
  },
  roleTargets: {
    list: () => ipcRenderer.invoke("role-targets:list"),
    create: (payload) => ipcRenderer.invoke("role-targets:create", payload),
    update: (id, payload) => ipcRenderer.invoke("role-targets:update", id, payload),
    delete: (id) => ipcRenderer.invoke("role-targets:delete", id)
  },
  contacts: {
    list: () => ipcRenderer.invoke("contacts:list"),
    create: (payload) => ipcRenderer.invoke("contacts:create", payload),
    update: (id, payload) => ipcRenderer.invoke("contacts:update", id, payload),
    delete: (id) => ipcRenderer.invoke("contacts:delete", id)
  },
  applications: {
    list: () => ipcRenderer.invoke("applications:list"),
    create: (payload) => ipcRenderer.invoke("applications:create", payload),
    update: (id, payload) => ipcRenderer.invoke("applications:update", id, payload),
    delete: (id) => ipcRenderer.invoke("applications:delete", id)
  },
  tasks: {
    list: () => ipcRenderer.invoke("tasks:list"),
    create: (payload) => ipcRenderer.invoke("tasks:create", payload),
    update: (id, payload) => ipcRenderer.invoke("tasks:update", id, payload),
    delete: (id) => ipcRenderer.invoke("tasks:delete", id)
  },
  interactions: {
    list: () => ipcRenderer.invoke("interactions:list"),
    create: (payload) => ipcRenderer.invoke("interactions:create", payload),
    update: (id, payload) => ipcRenderer.invoke("interactions:update", id, payload),
    delete: (id) => ipcRenderer.invoke("interactions:delete", id)
  },
  settings: {
    update: (payload) => ipcRenderer.invoke("settings:update", payload),
    clearUserActivity: () => ipcRenderer.invoke("settings:clear-user-activity"),
    resetFreshStart: () => ipcRenderer.invoke("settings:reset-fresh-start")
  }
};

contextBridge.exposeInMainWorld("postgrad", api);

import { type FormEvent, useEffect, useState } from "react";
import type { EntityPayload, SettingsSnapshot } from "../../types";
import { InsightBoard, PageHeader, SignalCard } from "../../components";

export function SettingsPage({
  settings,
  onSave,
  onClearUserActivity,
  onResetFreshStart
}: {
  settings: SettingsSnapshot;
  onSave: (payload: EntityPayload) => Promise<void>;
  onClearUserActivity: () => Promise<void>;
  onResetFreshStart: () => Promise<void>;
}) {
  const [draft, setDraft] = useState(settings);
  useEffect(() => setDraft(settings), [settings]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSave(draft);
  }
  async function confirmClearUserActivity() {
    const confirmed = window.confirm(
      "Clear all contacts, applications, tasks, interactions, resume versions, interview stories, and weekly plan records? Companies and role targets will stay."
    );
    if (confirmed) {
      await onClearUserActivity();
    }
  }
  async function confirmFreshReset() {
    const confirmed = window.confirm(
      "Reset to Fresh Start? This keeps the seeded company bank and role targets, then removes all user activity and proof-bank records."
    );
    if (confirmed) {
      await onResetFreshStart();
    }
  }
  return (
    <div className="page-stack">
      <PageHeader eyebrow="Local paths" title="Settings" detail="Local-only configuration. No auth, cloud sync, scraping, or external services." />
      <InsightBoard
        items={[
          {
            eyebrow: "Runtime status",
            title: "Local database resolved",
            detail: settings.databasePath || "Database path is resolved by Electron after startup.",
            meta: "sql.js",
            tone: "green"
          },
          {
            eyebrow: "Export target",
            title: settings.obsidianVaultPath || "No Obsidian path set",
            detail: settings.obsidianVaultPath ? "Path is saved for planned Markdown export workflows." : "Set this when the export writer is implemented.",
            meta: settings.obsidianVaultPath ? "Configured" : "Optional",
            tone: settings.obsidianVaultPath ? "blue" : "neutral"
          },
          {
            eyebrow: "Backup target",
            title: settings.backupFolder || "No backup folder set",
            detail: settings.backupFolder ? "Captured for later backup workflows; no automated restore runs yet." : "Backup automation is still planned.",
            meta: settings.backupFolder ? "Configured" : "Planned",
            tone: settings.backupFolder ? "gold" : "orange"
          }
        ]}
      />
      <section className="signal-grid">
        <SignalCard eyebrow="Runtime" title="SQLite local database" detail={settings.databasePath || "Database path is resolved by Electron at runtime."} tone="green" />
        <SignalCard eyebrow="Boundary" title="No cloud account required" detail="All current writes stay on this machine through the preload API." tone="blue" />
        <SignalCard eyebrow="Planned" title="Backup and restore" detail="Backup folder is captured now; automated restore remains future work." tone="gold" />
      </section>
      <section className="panel form-panel">
        <form onSubmit={submit}>
          <label>
            <span>Database path</span>
            <input value={draft.databasePath} readOnly />
          </label>
          <label>
            <span>Obsidian vault export path</span>
            <input value={draft.obsidianVaultPath} onChange={(event) => setDraft({ ...draft, obsidianVaultPath: event.target.value })} />
          </label>
          <label>
            <span>Backup folder</span>
            <input value={draft.backupFolder} onChange={(event) => setDraft({ ...draft, backupFolder: event.target.value })} />
          </label>
          <label>
            <span>Default city focus</span>
            <input value={draft.defaultCityFocus} onChange={(event) => setDraft({ ...draft, defaultCityFocus: event.target.value })} />
          </label>
          <label>
            <span>Default role lane</span>
            <input value={draft.defaultRoleLane} onChange={(event) => setDraft({ ...draft, defaultRoleLane: event.target.value })} />
          </label>
          <div className="form-actions">
            <button className="primary-button" type="submit">
              Save Settings
            </button>
          </div>
        </form>
      </section>
      <section className="panel form-panel danger-zone">
        <div className="panel-header">
          <div>
            <span className="eyebrow">Data hygiene</span>
            <h2>Fresh Start Reset</h2>
          </div>
        </div>
        <p className="muted-copy">
          These local-only actions remove activity records without deleting the company bank or role target lanes.
        </p>
        <div className="reset-actions">
          <button className="secondary-button" type="button" onClick={() => void confirmClearUserActivity()}>
            Clear All User Activity
          </button>
          <button className="danger-button" type="button" onClick={() => void confirmFreshReset()}>
            Reset to Fresh Start
          </button>
        </div>
      </section>
    </div>
  );
}


export type WorkspaceSyncState = 'syncing' | 'synced' | 'offline';

export interface WorkspaceSyncStatus {
  state: WorkspaceSyncState;
  lastSyncedAt: string | null;
  recordCount: number;
}

const LAST_SYNC_KEY = 'arina_sync_last_at';
const PENDING_KEY = 'ags-workspace-pending-v1';

function isSyncableKey(key: string): boolean {
  if (!key.startsWith('arina_')) return false;
  if (key.startsWith('arina_vault_')) return false;
  if (key === LAST_SYNC_KEY) return false;
  return true;
}

class WorkspaceSyncService {
  private isHydrating = false;
  private installed = false;
  private debounceTimer: number | null = null;
  private listeners = new Set<(status: WorkspaceSyncStatus) => void>();
  private pending = new Set<string>();
  private writeQueue: Promise<unknown> = Promise.resolve();
  private lastWriteAt = 0;
  private rememberPending(): void {
    try { localStorage.setItem(PENDING_KEY, JSON.stringify([...this.pending])); } catch { /* pending remains in memory */ }
  }
  private restorePending(): void {
    try {
      const keys: unknown = JSON.parse(localStorage.getItem(PENDING_KEY) || '[]');
      if (Array.isArray(keys)) for (const k of keys) if (typeof k === 'string' && isSyncableKey(k)) this.pending.add(k);
    } catch { /* ignore invalid pending metadata */ }
  }
  private status: WorkspaceSyncStatus = {
    state: 'synced',
    lastSyncedAt: null,
    recordCount: 0,
  };

  public subscribe(listener: (status: WorkspaceSyncStatus) => void): () => void {
    this.listeners.add(listener);
    listener(this.status);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(next: Partial<WorkspaceSyncStatus>): void {
    this.status = { ...this.status, ...next };
    this.listeners.forEach((cb) => cb(this.status));
  }

  public collectLocalRecords(): Record<string, string> {
    const records: Record<string, string> = {};
    if (typeof window === 'undefined') return records;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && isSyncableKey(key)) {
          const val = localStorage.getItem(key);
          if (val !== null) {
            records[key] = val;
          }
        }
      }
    } catch {
      // ignore storage read error
    }
    return records;
  }

  public async hydrateFromServer(): Promise<{ hydrated: boolean }> {
    if (typeof window === 'undefined') return { hydrated: false };

    try {
      this.emit({ state: 'syncing' });
      this.restorePending();
      const res = await fetch('/api/workspace-state', { cache: 'no-store', signal: AbortSignal.timeout(15000) });
      if (!res.ok) {
        this.emit({ state: 'offline' });
        return { hydrated: false };
      }

      const data = await res.json();
      const serverRecords: Record<string, string> =
        data?.records && typeof data.records === 'object' ? data.records : {};
      const serverKeys = Object.keys(serverRecords).filter(isSyncableKey);
      const localRecords = this.collectLocalRecords();
      const localKeys = Object.keys(localRecords);

      let didHydrate = false;

      if (serverKeys.length > 0) {
        const localSyncAt = localStorage.getItem(LAST_SYNC_KEY) || '';
        const serverNewer = !localSyncAt || (data.updatedAt && data.updatedAt > localSyncAt);

        this.isHydrating = true;
        try {
          for (const key of serverKeys) {
            if (this.pending.has(key)) continue; // Never replace unconfirmed local changes.
            const localVal = localStorage.getItem(key);
            if (localVal === null || serverNewer) {
              if (localVal !== serverRecords[key]) {
                localStorage.setItem(key, serverRecords[key]);
                didHydrate = true;
              }
            }
          }
          if (data.updatedAt) {
            localStorage.setItem(LAST_SYNC_KEY, data.updatedAt);
          }
        } finally {
          this.isHydrating = false;
        }

        // Push any local-only keys that are not yet on server
        const localOnly: Record<string, string> = {};
        for (const k of localKeys) {
          if (!(k in serverRecords)) {
            localOnly[k] = localRecords[k];
          }
        }
        for (const k of Object.keys(localOnly)) this.pending.add(k);
        this.rememberPending();
        if (this.pending.size && !(await this.flushPending())) return { hydrated: didHydrate };

        const totalKeys = Object.keys(this.collectLocalRecords()).length;
        this.emit({
          state: 'synced',
          lastSyncedAt: this.status.lastSyncedAt || data.updatedAt || new Date().toISOString(),
          recordCount: totalKeys,
        });
        return { hydrated: didHydrate };
      }

      // Server store is empty -> seed it with any existing local records
      if (localKeys.length > 0 || this.pending.size > 0) {
        for (const k of localKeys) this.pending.add(k);
        this.rememberPending();
        await this.flushPending();
      } else {
        this.emit({
          state: 'synced',
          lastSyncedAt: new Date().toISOString(),
          recordCount: 0,
        });
      }
      return { hydrated: false };
    } catch {
      this.emit({ state: 'offline' });
      return { hydrated: false };
    }
  }

  public installAutoSync(): () => void {
    if (typeof window === 'undefined' || this.installed) return () => {};
    this.installed = true;
    this.restorePending();

    const proto = Storage.prototype;
    const origSetItem = proto.setItem;
    const origRemoveItem = proto.removeItem;
    const self = this;

    proto.setItem = function (key: string, value: string) {
      origSetItem.call(this, key, value);
      if (this === window.localStorage && !self.isHydrating && isSyncableKey(key)) {
        self.markPending(key);
      }
    };

    proto.removeItem = function (key: string) {
      origRemoveItem.call(this, key);
      if (this === window.localStorage && !self.isHydrating && isSyncableKey(key)) {
        self.markPending(key);
      }
    };
    const retry = () => { if (self.pending.size) void self.flushPending(); };
    window.addEventListener('online', retry);
    window.addEventListener('focus', retry);
    return () => {
      window.removeEventListener('online', retry);
      window.removeEventListener('focus', retry);
      proto.setItem = origSetItem;
      proto.removeItem = origRemoveItem;
      if (self.debounceTimer !== null) window.clearTimeout(self.debounceTimer);
      self.debounceTimer = null;
      self.installed = false;
    };
  }

  private markPending(key: string): void {
    this.pending.add(key);
    this.rememberPending();
    this.emit({ state: 'syncing' });
    if (this.debounceTimer !== null) window.clearTimeout(this.debounceTimer);
    this.debounceTimer = window.setTimeout(() => {
      this.debounceTimer = null;
      void this.flushPending();
    }, 350);
  }

  // Await this before telling the user that a local style was saved in the cloud.
  public async flushPending(): Promise<boolean> {
    if (this.debounceTimer !== null) window.clearTimeout(this.debounceTimer);
    this.debounceTimer = null;
    this.restorePending();
    return this.enqueue(async () => {
      const payload: Record<string, string | null> = {};
      for (const k of this.pending) payload[k] = localStorage.getItem(k);
      if (!Object.keys(payload).length) return true;
      return this.writeRecords(payload);
    });
  }

  private enqueue(task: () => Promise<boolean>): Promise<boolean> {
    const next = this.writeQueue.then(task, task).catch(() => {
      this.emit({ state: 'offline' });
      return false;
    });
    this.writeQueue = next;
    return next;
  }

  public async pushRecords(records: Record<string, string | null>): Promise<boolean> {
    return this.enqueue(() => this.writeRecords(records));
  }

  private async writeRecords(records: Record<string, string | null>): Promise<boolean> {
    if (typeof window === 'undefined') return false;
    this.emit({ state: 'syncing' });
    try {
      // Cloudflare KV has a per-key write rate limit. Serialize and pace writes.
      for (let attempt = 0; attempt < 2; attempt++) {
        const pause = Math.max(0, 1100 - (Date.now() - this.lastWriteAt));
        if (pause) await new Promise(resolve => window.setTimeout(resolve, pause));
        const res = await fetch('/api/workspace-state', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ records }),
          signal: AbortSignal.timeout(20000),
        });
        this.lastWriteAt = Date.now();
        if (!res.ok) {
          if (attempt === 0 && (res.status === 429 || res.status >= 500)) continue;
          this.emit({ state: 'offline' });
          return false;
        }
        const data = await res.json();
        if (data?.ok !== true) {
          this.emit({ state: 'offline' });
          return false;
        }
        // A newer edit made during the request stays pending.
        for (const [k, v] of Object.entries(records)) {
          if (localStorage.getItem(k) === v) this.pending.delete(k);
        }
        this.rememberPending();
        if (data.updatedAt) {
          try { localStorage.setItem(LAST_SYNC_KEY, data.updatedAt); } catch { /* metadata only */ }
        }
        this.emit({
          state: this.pending.size ? 'syncing' : 'synced',
          lastSyncedAt: data.updatedAt || new Date().toISOString(),
          recordCount: data.keyCount ?? Object.keys(this.collectLocalRecords()).length,
        });
        return true;
      }
      return false;
    } catch {
      this.emit({ state: 'offline' });
      return false;
    }
  }

  public async resetServerStore(): Promise<void> {
    if (typeof window === 'undefined') return;
    try {
      const response = await fetch('/api/workspace-state', { method: 'DELETE' });
      if (!response.ok) {
        this.emit({ state: 'offline' });
        return;
      }
      this.pending.clear();
      this.rememberPending();
      this.isHydrating = true;
      try {
        localStorage.removeItem(LAST_SYNC_KEY);
      } finally {
        this.isHydrating = false;
      }
      this.emit({ state: 'synced', lastSyncedAt: new Date().toISOString(), recordCount: 0 });
    } catch {
      this.emit({ state: 'offline' });
    }
  }

  public exportBackupJson(): void {
    const records = this.collectLocalRecords();
    const payload = {
      app: 'Arina Global Sourcing Co. — GarmentFlow AI',
      exportedAt: new Date().toISOString(),
      version: 1,
      records,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Arina_Global_Workspace_Backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  public async importBackupJson(file: File): Promise<number> {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const records: Record<string, string> =
      parsed?.records && typeof parsed.records === 'object' ? parsed.records : {};
    const validEntries = Object.entries(records).filter(
      ([k, v]) => isSyncableKey(k) && typeof v === 'string'
    );
    if (validEntries.length === 0) {
      throw new Error('No valid Arina Global workspace records found in backup file.');
    }

    this.isHydrating = true;
    try {
      for (const [k, v] of validEntries) {
        localStorage.setItem(k, v);
      }
    } finally {
      this.isHydrating = false;
    }

    for (const [k] of validEntries) this.pending.add(k);
    this.rememberPending();
    if (!(await this.flushPending())) throw new Error('Backup restored locally, but cloud synchronization failed. Retry when connected.');
    return validEntries.length;
  }
}

export const workspaceSyncService = new WorkspaceSyncService();

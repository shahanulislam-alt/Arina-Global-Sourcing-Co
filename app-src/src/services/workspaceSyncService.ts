export type WorkspaceSyncState = 'syncing' | 'synced' | 'offline';

export interface WorkspaceSyncStatus {
  state: WorkspaceSyncState;
  lastSyncedAt: string | null;
  recordCount: number;
}

const LAST_SYNC_KEY = 'arina_sync_last_at';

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
      const res = await fetch('/api/workspace-state');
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
        if (Object.keys(localOnly).length > 0) {
          await this.pushRecords(localOnly);
          if (this.status.state === 'offline') return { hydrated: didHydrate };
        }

        const totalKeys = Object.keys(this.collectLocalRecords()).length;
        this.emit({
          state: 'synced',
          lastSyncedAt: data.updatedAt || new Date().toISOString(),
          recordCount: totalKeys,
        });
        return { hydrated: didHydrate };
      }

      // Server store is empty -> seed it with any existing local records
      if (localKeys.length > 0) {
        await this.pushRecords(localRecords);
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

    const proto = Storage.prototype;
    const origSetItem = proto.setItem;
    const origRemoveItem = proto.removeItem;
    const self = this;

    proto.setItem = function (key: string, value: string) {
      origSetItem.call(this, key, value);
      if (this === window.localStorage && !self.isHydrating && isSyncableKey(key)) {
        delete self.pendingRemovals[key];
        self.scheduleSync();
      }
    };

    proto.removeItem = function (key: string) {
      origRemoveItem.call(this, key);
      if (this === window.localStorage && !self.isHydrating && isSyncableKey(key)) {
        self.scheduleSync({ [key]: null });
      }
    };
    return () => {
      proto.setItem = origSetItem;
      proto.removeItem = origRemoveItem;
      if (self.debounceTimer !== null) window.clearTimeout(self.debounceTimer);
      self.debounceTimer = null;
      self.pendingRemovals = {};
      self.installed = false;
    };
  }

  private pendingRemovals: Record<string, null> = {};

  private scheduleSync(removals?: Record<string, null>): void {
    if (removals) {
      Object.assign(this.pendingRemovals, removals);
    }
    this.emit({ state: 'syncing' });
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
    }
    this.debounceTimer = window.setTimeout(() => {
      this.debounceTimer = null;
      const payload: Record<string, string | null> = {
        ...this.collectLocalRecords(),
        ...this.pendingRemovals,
      };
      this.pendingRemovals = {};
      void this.pushRecords(payload);
    }, 350);
  }

  public async pushRecords(records: Record<string, string | null>): Promise<void> {
    if (typeof window === 'undefined') return;
    try {
      const res = await fetch('/api/workspace-state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records }),
      });
      if (!res.ok) {
        this.emit({ state: 'offline' });
        return;
      }
      const data = await res.json();
      if (data?.updatedAt) {
        this.isHydrating = true;
        try {
          localStorage.setItem(LAST_SYNC_KEY, data.updatedAt);
        } finally {
          this.isHydrating = false;
        }
      }
      this.emit({
        state: 'synced',
        lastSyncedAt: data?.updatedAt || new Date().toISOString(),
        recordCount: data?.keyCount ?? Object.keys(this.collectLocalRecords()).length,
      });
    } catch {
      this.emit({ state: 'offline' });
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

    await this.pushRecords(Object.fromEntries(validEntries));
    return validEntries.length;
  }
}

export const workspaceSyncService = new WorkspaceSyncService();

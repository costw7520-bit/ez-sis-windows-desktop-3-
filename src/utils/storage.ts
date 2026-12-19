import { buildSeedDatabase } from '../data/seedData';
import type { BackupSnapshot, SISDatabase } from '../types/sis';
import { computeSyncChecksum, hashPin, normalizeStudentNames } from './calculations';

const DB_NAME = 'ez_sis_offline_db';
const DB_VERSION = 1;
const STORE_STATE = 'app_state';
const STORE_SNAPSHOTS = 'snapshots';
const LS_FALLBACK_KEY = 'ez_sis_db_v1';
const LS_SNAPSHOTS_KEY = 'ez_sis_snapshots_v1';

function openIndexedDB(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_STATE)) {
          db.createObjectStore(STORE_STATE);
        }
        if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) {
          db.createObjectStore(STORE_SNAPSHOTS, { keyPath: 'snapshot_id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadDatabase(): Promise<SISDatabase> {
  let loaded: SISDatabase | null = null;
  const idb = await openIndexedDB();
  if (idb) {
    loaded = await new Promise<SISDatabase | null>((resolve) => {
      try {
        const tx = idb.transaction(STORE_STATE, 'readonly');
        const store = tx.objectStore(STORE_STATE);
        const req = store.get('primary');
        req.onsuccess = () => resolve((req.result as SISDatabase) || null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  if (!loaded && typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(LS_FALLBACK_KEY);
      if (raw) {
        loaded = JSON.parse(raw) as SISDatabase;
      }
    } catch {
      loaded = null;
    }
  }

  if (!loaded) {
    loaded = buildSeedDatabase();
  } else if (Array.isArray(loaded.students)) {
    loaded = {
      ...loaded,
      students: loaded.students.map((s) => normalizeStudentNames(s)),
    };
  }

  // Ensure default PIN hash ('1234') is initialized securely on first run
  if (!loaded.security_config?.pin_hash) {
    const defaultHash = await hashPin('1234');
    loaded = {
      ...loaded,
      security_config: {
        pin_hash: defaultHash,
        pin_enabled: loaded.security_config?.pin_enabled ?? true,
        lock_timeout_minutes: loaded.security_config?.lock_timeout_minutes ?? 15,
      },
    };
  }

  await saveDatabase(loaded);
  return loaded;
}

export async function saveDatabase(db: SISDatabase): Promise<void> {
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(db));
    } catch {
      // Ignore quota fallback error if IndexedDB succeeds
    }
  }

  const idb = await openIndexedDB();
  if (idb) {
    await new Promise<void>((resolve) => {
      try {
        const tx = idb.transaction(STORE_STATE, 'readwrite');
        tx.objectStore(STORE_STATE).put(db, 'primary');
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
}

export async function listSnapshots(): Promise<BackupSnapshot[]> {
  const idb = await openIndexedDB();
  if (idb) {
    const rows = await new Promise<BackupSnapshot[]>((resolve) => {
      try {
        const tx = idb.transaction(STORE_SNAPSHOTS, 'readonly');
        const req = tx.objectStore(STORE_SNAPSHOTS).getAll();
        req.onsuccess = () => resolve((req.result as BackupSnapshot[]) || []);
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
    if (rows.length > 0) {
      return rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
    }
  }

  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(LS_SNAPSHOTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as BackupSnapshot[];
        return parsed.sort((a, b) => b.created_at.localeCompare(a.created_at));
      }
    } catch {
      return [];
    }
  }
  return [];
}

export async function createSnapshot(
  db: SISDatabase,
  label: string,
  kind: 'auto' | 'manual'
): Promise<BackupSnapshot> {
  const snapshot: BackupSnapshot = {
    snapshot_id: `SNP-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    created_at: new Date().toISOString(),
    label,
    kind,
    checksum: computeSyncChecksum(db),
    record_counts: {
      schools: db.schools_config.length,
      students: db.students.length,
      academics: db.academic_records.length,
      fees: db.fee_transactions.length,
    },
    payload: JSON.parse(JSON.stringify(db)) as SISDatabase,
  };

  const existing = await listSnapshots();
  const nextList = [snapshot, ...existing].slice(0, 12);

  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(LS_SNAPSHOTS_KEY, JSON.stringify(nextList));
    } catch {
      // keep latest 4 in localStorage if tight
      try {
        localStorage.setItem(LS_SNAPSHOTS_KEY, JSON.stringify(nextList.slice(0, 4)));
      } catch {
        // ignore
      }
    }
  }

  const idb = await openIndexedDB();
  if (idb) {
    await new Promise<void>((resolve) => {
      try {
        const tx = idb.transaction(STORE_SNAPSHOTS, 'readwrite');
        const store = tx.objectStore(STORE_SNAPSHOTS);
        store.clear();
        for (const item of nextList) {
          store.put(item);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  return snapshot;
}

export function exportJsonBackup(db: SISDatabase): void {
  const bundle = {
    app: 'EZ Student Information System',
    exported_at: new Date().toISOString(),
    checksum: computeSyncChecksum(db),
    payload: db,
  };
  const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `EZ-SIS-Backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

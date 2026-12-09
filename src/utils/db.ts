import { BrewLogEntry, Recipe, BeanInfo } from '../types';

const DB_NAME = 'hand_drip_coffee_db';
const DB_VERSION = 2;
const STORE_LOGS = 'brew_logs';
const STORE_RECIPES = 'custom_recipes';
const STORE_BEANS = 'custom_beans';
const STORE_FAVORITES = 'favorite_recipes';
const STORE_BREW_PROGRESS = 'brew_progress';
const LOCAL_STORAGE_KEY_PROGRESS = 'hand_drip_brew_progress';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      dbPromise = null;
      reject(new Error('IndexedDB not supported'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_LOGS)) {
        const logStore = db.createObjectStore(STORE_LOGS, { keyPath: 'id' });
        logStore.createIndex('timestamp', 'timestamp', { unique: false });
        logStore.createIndex('method', 'method', { unique: false });
        logStore.createIndex('recipeId', 'recipeId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_RECIPES)) {
        const recipeStore = db.createObjectStore(STORE_RECIPES, { keyPath: 'id' });
        recipeStore.createIndex('method', 'method', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_BEANS)) {
        db.createObjectStore(STORE_BEANS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_FAVORITES)) {
        db.createObjectStore(STORE_FAVORITES, { keyPath: 'recipeId' });
      }
      if (!db.objectStoreNames.contains(STORE_BREW_PROGRESS)) {
        db.createObjectStore(STORE_BREW_PROGRESS, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      db.onclose = () => {
        dbPromise = null;
      };
      resolve(db);
    };
    request.onerror = () => {
      dbPromise = null;
      reject(request.error);
    };
  });

  return dbPromise;
}

// LocalStorage fallback in case IndexedDB is restricted in sandboxed iframe
const LOCAL_STORAGE_KEY_LOGS = 'hand_drip_brew_logs_backup';
const LOCAL_STORAGE_KEY_RECIPES = 'hand_drip_custom_recipes_backup';
const LOCAL_STORAGE_KEY_BEANS = 'hand_drip_custom_beans_backup';

function getLocalStorageLogs(): BrewLogEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY_LOGS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalStorageLogs(logs: BrewLogEntry[]) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY_LOGS, JSON.stringify(logs));
  } catch {
    // ignore
  }
}

export async function getAllBrewLogs(): Promise<BrewLogEntry[]> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_LOGS, 'readonly');
      const store = tx.objectStore(STORE_LOGS);
      const request = store.getAll();

      request.onsuccess = () => {
        const logs: BrewLogEntry[] = request.result || [];
        logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        saveLocalStorageLogs(logs);
        resolve(logs);
      };

      request.onerror = () => {
        resolve(getLocalStorageLogs());
      };
    });
  } catch {
    return getLocalStorageLogs();
  }
}

export async function saveBrewLog(entry: BrewLogEntry): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_LOGS, 'readwrite');
      const store = tx.objectStore(STORE_LOGS);
      const request = store.put(entry);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch {
    // fallback handled below
  }
  const logs = getLocalStorageLogs();
  const existingIdx = logs.findIndex(l => l.id === entry.id);
  if (existingIdx >= 0) {
    logs[existingIdx] = entry;
  } else {
    logs.unshift(entry);
  }
  saveLocalStorageLogs(logs);
}

export async function updateBrewLog(entry: BrewLogEntry): Promise<void> {
  await saveBrewLog(entry);
}

export async function deleteBrewLog(id: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_LOGS, 'readwrite');
      const store = tx.objectStore(STORE_LOGS);
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch {
    // fallback
  }
  const logs = getLocalStorageLogs().filter(l => l.id !== id);
  saveLocalStorageLogs(logs);
}

export async function getAllCustomRecipes(): Promise<Recipe[]> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_RECIPES, 'readonly');
      const store = tx.objectStore(STORE_RECIPES);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => {
        try {
          const raw = localStorage.getItem(LOCAL_STORAGE_KEY_RECIPES);
          resolve(raw ? JSON.parse(raw) : []);
        } catch {
          resolve([]);
        }
      };
    });
  } catch {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY_RECIPES);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }
}

export async function saveCustomRecipe(recipe: Recipe): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_RECIPES, 'readwrite');
      const store = tx.objectStore(STORE_RECIPES);
      const request = store.put(recipe);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch {
    // fallback
  }
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY_RECIPES);
    const recipes: Recipe[] = raw ? JSON.parse(raw) : [];
    const idx = recipes.findIndex(r => r.id === recipe.id);
    if (idx >= 0) {
      recipes[idx] = recipe;
    } else {
      recipes.push(recipe);
    }
    localStorage.setItem(LOCAL_STORAGE_KEY_RECIPES, JSON.stringify(recipes));
  } catch {
    // ignore
  }
}

export async function deleteCustomRecipe(id: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_RECIPES, 'readwrite');
      const store = tx.objectStore(STORE_RECIPES);
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch {
    // fallback
  }
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY_RECIPES);
    const recipes: Recipe[] = raw ? JSON.parse(raw) : [];
    const filtered = recipes.filter(r => r.id !== id);
    localStorage.setItem(LOCAL_STORAGE_KEY_RECIPES, JSON.stringify(filtered));
  } catch {
    // ignore
  }
}

// === User Custom Coffee Beans Storage ===
export async function getAllCustomBeans(): Promise<BeanInfo[]> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_BEANS, 'readonly');
      const store = tx.objectStore(STORE_BEANS);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => {
        try {
          const raw = localStorage.getItem(LOCAL_STORAGE_KEY_BEANS);
          resolve(raw ? JSON.parse(raw) : []);
        } catch {
          resolve([]);
        }
      };
    });
  } catch {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY_BEANS);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }
}

export async function saveCustomBean(bean: BeanInfo): Promise<void> {
  const beanWithId: BeanInfo = {
    ...bean,
    id: bean.id || `bean_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    isCustom: true,
  };

  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_BEANS, 'readwrite');
      const store = tx.objectStore(STORE_BEANS);
      const request = store.put(beanWithId);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch {
    // fallback
  }

  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY_BEANS);
    const beans: BeanInfo[] = raw ? JSON.parse(raw) : [];
    const idx = beans.findIndex(b => b.id === beanWithId.id || (b.name === beanWithId.name && b.isCustom));
    if (idx >= 0) {
      beans[idx] = beanWithId;
    } else {
      beans.unshift(beanWithId);
    }
    localStorage.setItem(LOCAL_STORAGE_KEY_BEANS, JSON.stringify(beans));
  } catch {
    // ignore
  }
}

export async function deleteCustomBean(id: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_BEANS, 'readwrite');
      const store = tx.objectStore(STORE_BEANS);
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch {
    // fallback
  }

  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY_BEANS);
    const beans: BeanInfo[] = raw ? JSON.parse(raw) : [];
    const filtered = beans.filter(b => b.id !== id);
    localStorage.setItem(LOCAL_STORAGE_KEY_BEANS, JSON.stringify(filtered));
  } catch {
    // ignore
  }
}

/**
 * Export logs as CSV file download
 */
export function buildLogsCSV(logs: BrewLogEntry[]): string {
  const headers = [
    'Timestamp',
    'Method',
    'Recipe Name',
    'Bean Name',
    'Dose (g)',
    'Water (g)',
    'Ratio',
    'Grind',
    'Temp (°C)',
    'Rating',
    'Actual Scale (g)',
    'Deviation (g)',
    'Taste Descriptors',
    'Suggestion',
    'Notes'
  ];

  const escapeCSV = (val: string | number | null | undefined) => {
    if (val === null || val === undefined) return '""';
    let str = String(val);
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    str = str.replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = logs.map(entry => [
    escapeCSV(entry.timestamp),
    escapeCSV(entry.method),
    escapeCSV(entry.recipeName),
    escapeCSV(entry.beanName ?? ''),
    escapeCSV(entry.dose),
    escapeCSV(entry.water),
    escapeCSV(entry.ratio),
    escapeCSV(entry.grind),
    escapeCSV(entry.temp),
    escapeCSV(entry.rating),
    escapeCSV(entry.actualWeight ?? ''),
    escapeCSV(entry.deviation !== null && entry.deviation !== undefined ? `${entry.deviation > 0 ? '+' : ''}${entry.deviation}` : ''),
    escapeCSV(entry.descriptors ? entry.descriptors.join('; ') : ''),
    escapeCSV(entry.suggestion ?? ''),
    escapeCSV(entry.notes ?? '')
  ]);

  return '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
}

export function exportToCSV(logs: BrewLogEntry[]) {
  const csvContent = buildLogsCSV(logs);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const downloadAnchor = document.createElement('a');
  const dateStr = new Date().toISOString().split('T')[0];
  downloadAnchor.href = url;
  downloadAnchor.setAttribute('download', `coffee-brew-log-${dateStr}.csv`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
  URL.revokeObjectURL(url);
}

export const exportLogsAsCSV = exportToCSV;

// === Favorites Storage ===
const LOCAL_STORAGE_KEY_FAVORITES = 'hand_drip_favorites_backup';

function getLocalStorageFavorites(): string[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY_FAVORITES);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalStorageFavorites(favorites: string[]) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY_FAVORITES, JSON.stringify(favorites));
  } catch {
    // ignore
  }
}

export async function toggleFavorite(recipeId: string): Promise<boolean> {
  const isFav = await isFavorite(recipeId);

  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_FAVORITES, 'readwrite');
      const store = tx.objectStore(STORE_FAVORITES);
      if (isFav) {
        store.delete(recipeId);
      } else {
        store.put({ recipeId, timestamp: new Date().toISOString() });
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // fallback
  }

  const localFavs = getLocalStorageFavorites();
  if (isFav) {
    saveLocalStorageFavorites(localFavs.filter(id => id !== recipeId));
  } else {
    saveLocalStorageFavorites([...localFavs, recipeId]);
  }

  return !isFav;
}

export async function isFavorite(recipeId: string): Promise<boolean> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_FAVORITES, 'readonly');
      const store = tx.objectStore(STORE_FAVORITES);
      const request = store.get(recipeId);
      request.onsuccess = () => resolve(!!request.result);
      request.onerror = () => resolve(getLocalStorageFavorites().includes(recipeId));
    });
  } catch {
    return getLocalStorageFavorites().includes(recipeId);
  }
}

export interface BrewProgress {
  recipeId: string;
  currentStepIndex: number;
  elapsedTotalSec: number;
  stepElapsedSec: number;
  dose: number;
  ratio: string;
  totalWater: number;
  grind: string;
  timestamp: string;
}

export async function saveBrewProgress(progress: BrewProgress): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_BREW_PROGRESS, 'readwrite');
      const store = tx.objectStore(STORE_BREW_PROGRESS);
      store.put({ id: 'current', ...progress });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // fallback
  }
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY_PROGRESS, JSON.stringify(progress));
  } catch {
    // ignore
  }
}

export async function getBrewProgress(): Promise<BrewProgress | null> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_BREW_PROGRESS, 'readonly');
      const store = tx.objectStore(STORE_BREW_PROGRESS);
      const request = store.get('current');
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => {
        try {
          const raw = localStorage.getItem(LOCAL_STORAGE_KEY_PROGRESS);
          resolve(raw ? JSON.parse(raw) : null);
        } catch {
          resolve(null);
        }
      };
    });
  } catch {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY_PROGRESS);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
}

export async function clearBrewProgress(): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_BREW_PROGRESS, 'readwrite');
      const store = tx.objectStore(STORE_BREW_PROGRESS);
      store.delete('current');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // fallback
  }
  try {
    localStorage.removeItem(LOCAL_STORAGE_KEY_PROGRESS);
  } catch {
    // ignore
  }
}

export async function getFavoriteIds(): Promise<string[]> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_FAVORITES, 'readonly');
      const store = tx.objectStore(STORE_FAVORITES);
      const request = store.getAll();
      request.onsuccess = () => {
        const favs = request.result || [];
        resolve(favs.map((f: { recipeId: string }) => f.recipeId));
      };
      request.onerror = () => resolve(getLocalStorageFavorites());
    });
  } catch {
    return getLocalStorageFavorites();
  }
}

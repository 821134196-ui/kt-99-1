const STORAGE_PREFIX = 'regex_visualizer_';

export function getStorageKey(key: string): string {
  return STORAGE_PREFIX + key;
}

export function storageGet<T>(key: string, defaultValue: T): T {
  try {
    const raw = localStorage.getItem(getStorageKey(key));
    if (raw === null) return defaultValue;
    return JSON.parse(raw) as T;
  } catch {
    return defaultValue;
  }
}

export function storageSet<T>(key: string, value: T): void {
  try {
    localStorage.setItem(getStorageKey(key), JSON.stringify(value));
  } catch {
    console.warn('Failed to save to localStorage');
  }
}

export function storageRemove(key: string): void {
  localStorage.removeItem(getStorageKey(key));
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

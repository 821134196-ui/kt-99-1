import { create } from 'zustand';
import type { HistoryItem, RegexConfig } from '@/types';
import { generateId, storageGet, storageSet } from '@/utils';
import { useRegexStore } from './useRegexStore';

const MAX_HISTORY = 50;
const STORAGE_KEY = 'history';

interface HistoryState {
  history: HistoryItem[];
  pushHistory: (regexConfigId: string) => void;
  clearHistory: () => void;
  removeHistory: (id: string) => void;
  getConfigFromHistory: (historyId: string) => RegexConfig | null;
  exportHistory: () => HistoryItem[];
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  history: storageGet<HistoryItem[]>(STORAGE_KEY, []),

  pushHistory: (regexConfigId) => {
    set((state) => {
      const filtered = state.history.filter((h) => h.regexConfigId !== regexConfigId);
      const item: HistoryItem = { id: generateId(), regexConfigId, timestamp: Date.now() };
      const next = [item, ...filtered].slice(0, MAX_HISTORY);
      storageSet(STORAGE_KEY, next);
      return { history: next };
    });
  },

  clearHistory: () => {
    set({ history: [] });
    storageSet(STORAGE_KEY, []);
  },

  removeHistory: (id) => {
    set((state) => {
      const next = state.history.filter((h) => h.id !== id);
      storageSet(STORAGE_KEY, next);
      return { history: next };
    });
  },

  getConfigFromHistory: (historyId) => {
    const item = get().history.find((h) => h.id === historyId);
    if (!item) return null;
    return useRegexStore.getState().configs[item.regexConfigId] ?? null;
  },

  exportHistory: () => get().history,
}));

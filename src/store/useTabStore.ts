import { create } from 'zustand';
import type { Tab, RegexConfig } from '@/types';
import { generateId, storageGet, storageSet } from '@/utils';
import { useRegexStore } from './useRegexStore';

interface TabStoreState {
  tabs: Tab[];
  activeTabId: string | null;
  addTab: (title?: string, regexConfig?: Partial<RegexConfig>) => Tab;
  closeTab: (id: string) => void;
  activateTab: (id: string) => void;
  renameTab: (id: string, title: string) => void;
  swapTabs: (from: number, to: number) => void;
}

const STORAGE_KEY = 'tabs';

function loadInitialState(tabs: Tab[], activeId: string | null): { tabs: Tab[]; activeTabId: string | null } {
  if (tabs.length > 0) return { tabs, activeTabId: activeId ?? tabs[0].id };
  const cfgStore = useRegexStore.getState();
  const activeCfg = cfgStore.getActiveConfig() ?? cfgStore.createConfig();
  const defaultTab: Tab = {
    id: generateId(),
    regexConfigId: activeCfg.id,
    title: '未命名标签',
    active: true,
  };
  return { tabs: [defaultTab], activeTabId: defaultTab.id };
}

export const useTabStore = create<TabStoreState>((set, get) => {
  const storedTabs = storageGet<Tab[]>('tabs', []);
  const storedActive = storageGet<string | null>('active_tab_id', null);
  const initial = loadInitialState(storedTabs, storedActive);

  return {
    tabs: initial.tabs,
    activeTabId: initial.activeTabId,

    addTab: (title, regexConfig) => {
      const cfgStore = useRegexStore.getState();
      const cfg = cfgStore.createConfig(regexConfig);
      const tab: Tab = {
        id: generateId(),
        regexConfigId: cfg.id,
        title: title ?? `标签 ${get().tabs.length + 1}`,
        active: false,
      };
      set((state) => {
        const nextTabs = state.tabs.map((t) => ({ ...t, active: false })).concat({ ...tab, active: true });
        storageSet(STORAGE_KEY, nextTabs);
        storageSet('active_tab_id', tab.id);
        return { tabs: nextTabs, activeTabId: tab.id };
      });
      cfgStore.setActiveConfig(cfg.id);
      return tab;
    },

    closeTab: (id) => {
      set((state) => {
        const idx = state.tabs.findIndex((t) => t.id === id);
        if (idx === -1) return state;
        const nextTabs = state.tabs.filter((t) => t.id !== id);
        let nextActive = state.activeTabId;
        if (state.activeTabId === id && nextTabs.length > 0) {
          const newIdx = Math.max(0, idx - 1);
          nextTabs[newIdx] = { ...nextTabs[newIdx], active: true };
          nextActive = nextTabs[newIdx].id;
          const cfg = useRegexStore.getState().configs[nextTabs[newIdx].regexConfigId];
          if (cfg) useRegexStore.getState().setActiveConfig(cfg.id);
        }
        storageSet(STORAGE_KEY, nextTabs);
        if (nextActive) storageSet('active_tab_id', nextActive);
        return { tabs: nextTabs, activeTabId: nextActive ?? null };
      });
    },

    activateTab: (id) => {
      set((state) => {
        const nextTabs = state.tabs.map((t) => ({ ...t, active: t.id === id }));
        storageSet(STORAGE_KEY, nextTabs);
        storageSet('active_tab_id', id);
        const tab = nextTabs.find((t) => t.id === id);
        if (tab) useRegexStore.getState().setActiveConfig(tab.regexConfigId);
        return { tabs: nextTabs, activeTabId: id };
      });
    },

    renameTab: (id, title) => {
      set((state) => {
        const nextTabs = state.tabs.map((t) => (t.id === id ? { ...t, title } : t));
        storageSet(STORAGE_KEY, nextTabs);
        return { tabs: nextTabs };
      });
    },

    swapTabs: (from, to) => {
      set((state) => {
        const arr = [...state.tabs];
        const [moved] = arr.splice(from, 1);
        arr.splice(to, 0, moved);
        storageSet(STORAGE_KEY, arr);
        return { tabs: arr };
      });
    },
  };
});

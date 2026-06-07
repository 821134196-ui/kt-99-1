import { create } from 'zustand';
import type { RegexConfig } from '@/types';
import { generateId, storageGet, storageSet } from '@/utils';

interface RegexStoreState {
  configs: Record<string, RegexConfig>;
  activeConfigId: string | null;
  getActiveConfig: () => RegexConfig | null;
  setActiveConfig: (id: string) => void;
  createConfig: (partial?: Partial<RegexConfig>) => RegexConfig;
  updateConfig: (id: string, patch: Partial<RegexConfig>) => void;
  deleteConfig: (id: string) => void;
  importConfigs: (configs: RegexConfig[]) => string[];
  exportAllConfigs: () => RegexConfig[];
}

function createDefaultConfig(partial?: Partial<RegexConfig>): RegexConfig {
  const now = Date.now();
  return {
    id: generateId(),
    pattern: '',
    flags: [],
    testText: '',
    replacement: '',
    label: undefined,
    createdAt: now,
    updatedAt: now,
    ...partial,
  };
}

const STORAGE_KEY = 'regex_configs';

function loadInitialState(): { configs: Record<string, RegexConfig>; activeConfigId: string | null } {
  const configs = storageGet<RegexConfig[]>('regex_configs', []);
  const activeId = storageGet<string | null>('active_config_id', null);
  const map: Record<string, RegexConfig> = {};
  configs.forEach((c) => {
    map[c.id] = c;
  });
  if (configs.length === 0) {
    const defaultCfg = createDefaultConfig({
      pattern: '(\\w+)@(\\w+)\\.(\\w+)',
      testText: 'user@example.com\nadmin@test.org\ninvalid-email',
    });
    map[defaultCfg.id] = defaultCfg;
    return { configs: map, activeConfigId: defaultCfg.id };
  }
  return {
    configs: map,
    activeConfigId: activeId && map[activeId] ? activeId : configs[0]?.id ?? null,
  };
}

export const useRegexStore = create<RegexStoreState>((set, get) => {
  const initial = loadInitialState();
  return {
    configs: initial.configs,
    activeConfigId: initial.activeConfigId,

    getActiveConfig: () => {
      const { configs, activeConfigId } = get();
      return activeConfigId ? configs[activeConfigId] ?? null : null;
    },

    setActiveConfig: (id) => {
      set({ activeConfigId: id });
      storageSet('active_config_id', id);
    },

    createConfig: (partial) => {
      const cfg = createDefaultConfig(partial);
      set((state) => {
        const next = { ...state.configs, [cfg.id]: cfg };
        storageSet(STORAGE_KEY, Object.values(next));
        return { configs: next, activeConfigId: cfg.id };
      });
      return cfg;
    },

    updateConfig: (id, patch) => {
      set((state) => {
        const current = state.configs[id];
        if (!current) return state;
        const updated: RegexConfig = { ...current, ...patch, updatedAt: Date.now() };
        const next = { ...state.configs, [id]: updated };
        storageSet(STORAGE_KEY, Object.values(next));
        return { configs: next };
      });
    },

    deleteConfig: (id) => {
      set((state) => {
        const { [id]: _, ...rest } = state.configs;
        const nextActive = state.activeConfigId === id ? Object.keys(rest)[0] ?? null : state.activeConfigId;
        storageSet(STORAGE_KEY, Object.values(rest));
        if (nextActive) storageSet('active_config_id', nextActive);
        return { configs: rest, activeConfigId: nextActive };
      });
    },

    importConfigs: (configs) => {
      const ids: string[] = [];
      set((state) => {
        const next = { ...state.configs };
        configs.forEach((cfg) => {
          const id = generateId();
          const imported = { ...cfg, id, createdAt: Date.now(), updatedAt: Date.now() };
          next[id] = imported;
          ids.push(id);
        });
        storageSet(STORAGE_KEY, Object.values(next));
        const activeId = ids[0] ?? state.activeConfigId;
        if (activeId) storageSet('active_config_id', activeId);
        return { configs: next, activeConfigId: activeId };
      });
      return ids;
    },

    exportAllConfigs: () => Object.values(get().configs),
  };
});

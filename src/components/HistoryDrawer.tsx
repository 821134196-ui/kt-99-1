import { useRef, useState } from 'react';
import { X, Trash2, Upload, Download, Clock, AlertCircle, History } from 'lucide-react';
import { useHistoryStore } from '@/store/useHistoryStore';
import { useRegexStore } from '@/store/useRegexStore';
import { useTabStore } from '@/store/useTabStore';
import { cn } from '@/utils';
import type { HistoryItem, RegexConfig } from '@/types';

interface HistoryDrawerProps {
  open: boolean;
  onClose: () => void;
}

function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHour = Math.floor(diffMs / 3600000);
  const diffDay = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return '刚刚';
  if (diffMin < 60) return `${diffMin} 分钟前`;
  if (diffHour < 24) return `${diffHour} 小时前`;
  if (diffDay < 7) return `${diffDay} 天前`;
  return date.toLocaleDateString('zh-CN');
}

export default function HistoryDrawer({ open, onClose }: HistoryDrawerProps) {
  const { history, removeHistory, clearHistory, getConfigFromHistory } = useHistoryStore();
  const { configs, importConfigs, exportAllConfigs } = useRegexStore();
  const { addTab } = useTabStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  };

  const loadHistory = (item: HistoryItem) => {
    const cfg = getConfigFromHistory(item.id);
    if (cfg) {
      addTab(cfg.label ?? '历史记录', {
        pattern: cfg.pattern,
        flags: cfg.flags,
        testText: cfg.testText,
        replacement: cfg.replacement,
        label: cfg.label,
      });
      onClose();
    }
  };

  const handleExport = () => {
    const exportedConfigs: RegexConfig[] = [];
    history.forEach((h) => {
      const cfg = configs[h.regexConfigId];
      if (cfg) exportedConfigs.push(cfg);
    });
    const allConfigs = exportAllConfigs();
    const data = {
      version: 1,
      exportedAt: Date.now(),
      history: history.map((h) => ({
        ...h,
        config: configs[h.regexConfigId] ?? null,
      })),
      allConfigs,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `regex-history-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('已导出历史记录');
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const configsToImport: RegexConfig[] = [];
      if (Array.isArray(data)) {
        configsToImport.push(...data);
      } else if (data.history && Array.isArray(data.history)) {
        data.history.forEach((h: { config: RegexConfig | null }) => {
          if (h.config) configsToImport.push(h.config);
        });
      } else if (data.allConfigs && Array.isArray(data.allConfigs)) {
        configsToImport.push(...data.allConfigs);
      }
      if (configsToImport.length === 0) {
        showToast('未找到可导入的配置');
        return;
      }
      importConfigs(configsToImport);
      showToast(`已导入 ${configsToImport.length} 条配置`);
    } catch {
      showToast('导入失败，文件格式错误');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <>
      <div
        className={cn(
          'fixed inset-0 bg-black/50 z-40 transition-opacity duration-200',
          open ? 'opacity-100' : 'opacity-0 pointer-events-none'
        )}
        onClick={onClose}
      />

      <div
        className={cn(
          'fixed top-0 right-0 h-full w-96 bg-ink-900 border-l border-ink-700 z-50 flex flex-col transition-transform duration-300 shadow-2xl',
          open ? 'translate-x-0' : 'translate-x-full'
        )}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-ink-700">
          <div className="flex items-center gap-2">
            <History size={18} className="text-neon-cyan" />
            <h2 className="text-sm font-semibold text-slate-100">历史记录</h2>
            <span className="text-xs text-slate-500">({history.length})</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded hover:bg-ink-700 text-slate-400 hover:text-slate-100 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex items-center gap-2 px-4 py-3 border-b border-ink-800">
          <button
            onClick={handleImportClick}
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-ink-800 text-slate-300 hover:bg-ink-700 hover:text-neon-cyan text-sm font-medium transition-colors"
          >
            <Upload size={14} />
            导入
          </button>
          <button
            onClick={handleExport}
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-ink-800 text-slate-300 hover:bg-ink-700 hover:text-neon-cyan text-sm font-medium transition-colors"
          >
            <Download size={14} />
            导出
          </button>
          <button
            onClick={() => {
              if (history.length > 0) {
                clearHistory();
                showToast('已清空历史记录');
              }
            }}
            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-ink-800 text-slate-400 hover:bg-ink-700 hover:text-neon-rose text-sm font-medium transition-colors"
            title="清空历史"
          >
            <Trash2 size={14} />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleImportFile}
          />
        </div>

        <div className="flex-1 overflow-y-auto">
          {history.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-500 px-6">
              <Clock size={40} className="mb-3 opacity-40" />
              <p className="text-sm">暂无历史记录</p>
              <p className="text-xs mt-1 text-slate-600">保存的正则配置将显示在这里</p>
            </div>
          ) : (
            <div className="p-3 space-y-2">
              {history.map((item) => {
                const cfg = configs[item.regexConfigId];
                return (
                  <div
                    key={item.id}
                    className="group p-3 rounded-lg bg-ink-800 border border-ink-700 hover:border-neon-cyan/40 transition-all"
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-slate-200 truncate">
                          {cfg?.label ?? '未命名配置'}
                        </div>
                        <div className="flex items-center gap-1 mt-0.5 text-xs text-slate-500">
                          <Clock size={10} />
                          {formatTime(item.timestamp)}
                        </div>
                      </div>
                      <button
                        onClick={() => removeHistory(item.id)}
                        className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-ink-700 text-slate-400 hover:text-neon-rose transition-all"
                        title="删除"
                      >
                        <X size={14} />
                      </button>
                    </div>

                    {cfg ? (
                      <>
                        <div className="font-mono text-xs text-neon-cyan bg-ink-900 rounded px-2 py-1.5 mb-2 truncate">
                          {cfg.pattern || <span className="text-slate-600">(空模式)</span>}
                        </div>
                        {cfg.testText && (
                          <div className="text-xs text-slate-400 line-clamp-2 mb-2">
                            {cfg.testText.slice(0, 80)}
                            {cfg.testText.length > 80 && '...'}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="flex items-center gap-1 text-xs text-neon-amber bg-ink-900 rounded px-2 py-1.5">
                        <AlertCircle size={12} />
                        配置已丢失
                      </div>
                    )}

                    <button
                      onClick={() => loadHistory(item)}
                      disabled={!cfg}
                      className={cn(
                        'w-full mt-1 px-3 py-1.5 rounded text-xs font-medium transition-colors',
                        cfg
                          ? 'bg-ink-700 text-slate-200 hover:bg-neon-cyan/20 hover:text-neon-cyan'
                          : 'bg-ink-700/50 text-slate-600 cursor-not-allowed'
                      )}
                    >
                      加载配置
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {toast && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-ink-700 text-slate-200 text-sm shadow-glow animate-fade-in">
            {toast}
          </div>
        )}
      </div>
    </>
  );
}

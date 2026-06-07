import { useState, useRef, useEffect } from 'react';
import { Plus, X, Pencil, Check } from 'lucide-react';
import { useTabStore } from '@/store/useTabStore';
import { cn } from '@/utils';

export default function TabBar() {
  const { tabs, activeTabId, addTab, closeTab, activateTab, renameTab } = useTabStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingId && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingId]);

  const startRename = (id: string, currentTitle: string) => {
    setEditingId(id);
    setEditingTitle(currentTitle);
  };

  const confirmRename = () => {
    if (editingId && editingTitle.trim()) {
      renameTab(editingId, editingTitle.trim());
    }
    setEditingId(null);
    setEditingTitle('');
  };

  const cancelRename = () => {
    setEditingId(null);
    setEditingTitle('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') confirmRename();
    if (e.key === 'Escape') cancelRename();
  };

  return (
    <div className="flex items-center gap-2 px-4 py-2 bg-ink-900 border-b border-ink-700 overflow-x-auto">
      <div className="flex items-center gap-1.5">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          const isEditing = editingId === tab.id;

          return (
            <div
              key={tab.id}
              onClick={() => !isEditing && activateTab(tab.id)}
              className={cn(
                'group flex items-center gap-1.5 px-3 py-1.5 rounded-full cursor-pointer transition-all duration-200',
                isActive
                  ? 'bg-ink-700 text-neon-cyan shadow-glow'
                  : 'bg-ink-800 text-slate-300 hover:bg-ink-700 hover:text-slate-100'
              )}
            >
              {isEditing ? (
                <input
                  ref={inputRef}
                  value={editingTitle}
                  onChange={(e) => setEditingTitle(e.target.value)}
                  onKeyDown={handleKeyDown}
                  onBlur={confirmRename}
                  onClick={(e) => e.stopPropagation()}
                  className="bg-transparent outline-none text-sm w-24 placeholder-slate-500 text-neon-cyan"
                  placeholder="标签名"
                />
              ) : (
                <span className="text-sm font-medium max-w-32 truncate">{tab.title}</span>
              )}

              <div className="flex items-center gap-0.5">
                {isEditing ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      confirmRename();
                    }}
                    className="p-0.5 rounded hover:bg-ink-600 text-neon-emerald transition-colors"
                  >
                    <Check size={12} />
                  </button>
                ) : (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      startRename(tab.id, tab.title);
                    }}
                    className={cn(
                      'p-0.5 rounded opacity-0 group-hover:opacity-100 transition-all',
                      isActive ? 'hover:bg-ink-600 text-slate-400 hover:text-neon-cyan' : 'hover:bg-ink-600 text-slate-500 hover:text-slate-200'
                    )}
                  >
                    <Pencil size={12} />
                  </button>
                )}

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    closeTab(tab.id);
                  }}
                  className={cn(
                    'p-0.5 rounded opacity-0 group-hover:opacity-100 transition-all',
                    isActive ? 'hover:bg-ink-600 text-slate-400 hover:text-neon-rose' : 'hover:bg-ink-600 text-slate-500 hover:text-neon-rose'
                  )}
                >
                  <X size={12} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <button
        onClick={() => addTab()}
        className="flex items-center justify-center w-7 h-7 rounded-full bg-ink-800 text-slate-400 hover:bg-ink-700 hover:text-neon-cyan transition-all"
      >
        <Plus size={16} />
      </button>
    </div>
  );
}

import { useState } from 'react';
import { History, Regex } from 'lucide-react';
import TabBar from '@/components/TabBar';
import HistoryDrawer from '@/components/HistoryDrawer';
import PerformanceBanner from '@/components/PerformanceBanner';
import EditorPanel from '@/components/panels/EditorPanel';
import TestPanel from '@/components/panels/TestPanel';
import VisualizerPanel from '@/components/panels/VisualizerPanel';
import ToolboxPanel from '@/components/panels/ToolboxPanel';

export default function App() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="h-full w-full flex flex-col">
      <header className="flex items-center gap-3 px-5 py-3 border-b border-white/10 bg-ink-950/60 backdrop-blur">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-neon-cyan via-neon-violet to-neon-rose flex items-center justify-center shadow-glow">
            <Regex className="w-5 h-5 text-ink-950" strokeWidth={2.5} />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="font-display font-bold text-[15px] tracking-wide text-white">
              RegexLab
            </span>
            <span className="text-[11px] text-slate-400">正则表达式可视化测试工作台</span>
          </div>
        </div>
        <div className="flex-1">
          <TabBar />
        </div>
        <button
          className="btn-ghost"
          onClick={() => setDrawerOpen(true)}
          title="历史记录 / 导入导出"
        >
          <History className="w-4 h-4" />
          <span className="hidden sm:inline">历史</span>
        </button>
      </header>

      <PerformanceBanner />

      <main className="flex-1 min-h-0 p-4 overflow-auto scrollbar">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 h-full min-h-[800px]">
          <section className="xl:col-span-4 flex flex-col gap-4 min-h-0">
            <EditorPanel />
            <TestPanel />
          </section>

          <section className="xl:col-span-4 min-h-0">
            <VisualizerPanel />
          </section>

          <section className="xl:col-span-4 min-h-0">
            <ToolboxPanel />
          </section>
        </div>
      </main>

      <footer className="px-5 py-2 border-t border-white/10 bg-ink-950/60 backdrop-blur text-[11px] text-slate-500 flex items-center justify-between">
        <span>纯前端 · 数据仅存储于本地浏览器</span>
        <span>
          解析器 · 匹配引擎 · 可视化 · 代码生成 · 扩展点遵循{' '}
          <code className="text-neon-cyan">CodeGenerator</code> 接口
        </span>
      </footer>

      <HistoryDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </div>
  );
}

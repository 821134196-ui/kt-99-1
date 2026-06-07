import { useState, useMemo } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, X } from 'lucide-react';
import { useRegexStore } from '@/store/useRegexStore';
import { detectRisk } from '@/core/matcher';
import { cn } from '@/utils';

export default function PerformanceBanner() {
  const { getActiveConfig } = useRegexStore();
  const [expanded, setExpanded] = useState(true);
  const [dismissed, setDismissed] = useState(false);

  const activeConfig = getActiveConfig();
  const pattern = activeConfig?.pattern ?? '';

  const risk = useMemo(() => {
    if (!pattern) return null;
    return detectRisk(pattern);
  }, [pattern]);

  const hasRisk = risk?.hasRisk ?? false;

  if (!hasRisk || dismissed) return null;

  return (
    <div className="relative">
      <div className="flex items-stretch bg-gradient-to-r from-neon-amber/10 via-neon-rose/10 to-neon-amber/10 border-b border-neon-amber/30">
        <div className="flex items-center gap-2 px-4 py-2.5 flex-1">
          <div className="flex items-center justify-center w-7 h-7 rounded-full bg-neon-amber/20 shrink-0">
            <AlertTriangle size={16} className="text-neon-amber animate-pulse-slow" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-neon-amber">
              检测到潜在的性能风险
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              当前正则表达式可能存在灾难性回溯问题
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setExpanded((v) => !v)}
              className="p-1.5 rounded hover:bg-ink-800 text-slate-400 hover:text-slate-200 transition-colors"
              title={expanded ? '收起详情' : '展开详情'}
            >
              {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            <button
              onClick={() => setDismissed(true)}
              className="p-1.5 rounded hover:bg-ink-800 text-slate-400 hover:text-neon-rose transition-colors"
              title="关闭提示"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      </div>

      <div
        className={cn(
          'overflow-hidden transition-all duration-300 bg-ink-900/80 border-b border-neon-amber/20',
          expanded ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
        )}
      >
        <div className="px-4 py-3">
          <div className="text-xs text-slate-400 mb-2 font-medium">风险详情：</div>
          <ul className="space-y-1.5">
            {risk?.details.map((detail, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-xs text-slate-300"
              >
                <span className="text-neon-amber mt-0.5">•</span>
                <span>{detail}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 pt-3 border-t border-ink-700">
            <div className="text-xs text-slate-500 leading-relaxed">
              <span className="text-slate-400 font-medium">建议：</span>
              避免使用嵌套量词，考虑将可选量词移到分组外部，或使用原子组、占有量词等优化方式。对于复杂匹配，可考虑拆分多个简单正则表达式逐步处理。
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

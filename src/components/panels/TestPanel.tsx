import { useMemo, useState } from 'react';
import { Beaker, ArrowRightLeft, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useRegexStore } from '@/store/useRegexStore';
import { match, replace } from '@/core/matcher';
import type { MatchItem } from '@/core/matcher/types';
import { cn } from '@/utils';

const GROUP_COLORS = [
  'hl-group-0',
  'hl-group-1',
  'hl-group-2',
  'hl-group-3',
  'hl-group-4',
  'hl-group-5',
];

function HighlightedText({
  text,
  matches,
}: {
  text: string;
  matches: MatchItem[];
}) {
  if (!text) return <span className="text-slate-500">（空文本）</span>;
  if (matches.length === 0) return <span>{text}</span>;

  const parts: JSX.Element[] = [];
  let cursor = 0;

  matches.forEach((m, idx) => {
    if (m.start > cursor) {
      parts.push(<span key={`t-${idx}`}>{text.slice(cursor, m.start)}</span>);
    }

    if (m.groups.length > 0) {
      let innerCursor = 0;
      const innerParts: JSX.Element[] = [];
      const sortedGroups = [...m.groups]
        .filter((g) => g.value && g.start >= m.start && g.end <= m.end)
        .sort((a, b) => a.start - b.start);

      sortedGroups.forEach((g, gi) => {
        const gStart = g.start - m.start;
        const gEnd = g.end - m.start;
        if (gStart > innerCursor) {
          innerParts.push(
            <span key={`gi-${gi}`}>{m.match.slice(innerCursor, gStart)}</span>,
          );
        }
        innerParts.push(
          <span
            key={`g-${gi}`}
            className={GROUP_COLORS[g.index % GROUP_COLORS.length]}
          >
            {g.value}
          </span>,
        );
        innerCursor = gEnd;
      });
      if (innerCursor < m.match.length) {
        innerParts.push(<span key="gtail">{m.match.slice(innerCursor)}</span>);
      }
      parts.push(
        <span key={`m-${idx}`} className="hl-match">
          {innerParts}
        </span>,
      );
    } else {
      parts.push(
        <span key={`m-${idx}`} className="hl-match">
          {m.match}
        </span>,
      );
    }

    cursor = m.end;
  });

  if (cursor < text.length) {
    parts.push(<span key="tail">{text.slice(cursor)}</span>);
  }

  return <>{parts}</>;
}

export default function TestPanel() {
  const activeConfig = useRegexStore((s) => s.getActiveConfig());
  const updateConfig = useRegexStore((s) => s.updateConfig);
  const [selectedMatch, setSelectedMatch] = useState<number | null>(null);

  const pattern = activeConfig?.pattern ?? '';
  const flags = activeConfig?.flags ?? [];
  const testText = activeConfig?.testText ?? '';
  const replacement = activeConfig?.replacement ?? '';
  const configId = activeConfig?.id;

  const matchResult = useMemo(() => {
    if (!pattern) return null;
    return match(pattern, flags, testText);
  }, [pattern, flags.join('|'), testText]);

  const replaceResult = useMemo(() => {
    if (!pattern || !testText) return null;
    return replace(pattern, flags, testText, replacement);
  }, [pattern, flags.join('|'), testText, replacement]);

  if (!activeConfig || !configId) {
    return (
      <div className="panel p-5">
        <div className="text-slate-400 text-sm">未选择正则配置</div>
      </div>
    );
  }

  const matches = matchResult?.matches ?? [];
  const selected = selectedMatch !== null ? matches[selectedMatch] : null;

  return (
    <div className="panel p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Beaker size={16} className="text-neon-violet" />
          <h3 className="panel-title">测试面板</h3>
        </div>
        {matchResult && (
          <div className="flex items-center gap-2 text-xs">
            {matchResult.success ? (
              <span className="flex items-center gap-1 text-emerald-400">
                <CheckCircle2 size={14} />
                {matches.length} 个匹配
              </span>
            ) : (
              <span className="flex items-center gap-1 text-red-400">
                <AlertTriangle size={14} />
                匹配失败
              </span>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium text-slate-400 uppercase tracking-wide">
            测试文本
          </label>
          <textarea
            value={testText}
            onChange={(e) => updateConfig(configId, { testText: e.target.value })}
            placeholder="输入要测试的文本..."
            className="input code-input resize-y min-h-[120px]"
            spellCheck={false}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium text-slate-400 uppercase tracking-wide">
            匹配结果高亮
          </label>
          <div className="input code-input min-h-[120px] overflow-auto whitespace-pre-wrap break-words scrollbar">
            {matchResult?.error ? (
              <span className="text-red-400 text-sm">{matchResult.error}</span>
            ) : (
              <HighlightedText text={testText} matches={matches} />
            )}
          </div>
        </div>
      </div>

      {matches.length > 0 && (
        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium text-slate-400 uppercase tracking-wide">
            捕获组详情{selectedMatch !== null ? `（匹配 #${selectedMatch + 1}）` : ''}
          </label>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {matches.map((m, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setSelectedMatch(selectedMatch === i ? null : i)}
                className={cn(
                  'chip font-mono text-xs',
                  selectedMatch === i ? 'chip-active' : 'chip-inactive',
                )}
              >
                #{i + 1}: "{m.match.length > 20 ? m.match.slice(0, 20) + '…' : m.match}"
              </button>
            ))}
          </div>
          <div className="rounded-xl border border-white/10 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-white/5">
                <tr className="text-left text-xs uppercase tracking-wide text-slate-400">
                  <th className="px-3 py-2 font-medium">组</th>
                  <th className="px-3 py-2 font-medium">名称</th>
                  <th className="px-3 py-2 font-medium">值</th>
                  <th className="px-3 py-2 font-medium">位置</th>
                </tr>
              </thead>
              <tbody>
                {(selected ? [selected] : matches).flatMap((m, mi) =>
                  m.groups.length === 0 ? (
                    <tr
                      key={`${mi}-empty`}
                      className="border-t border-white/5 text-slate-500"
                    >
                      <td className="px-3 py-2" colSpan={4}>
                        （无捕获组）
                      </td>
                    </tr>
                  ) : (
                    m.groups.map((g) => (
                      <tr key={`${mi}-${g.index}`} className="border-t border-white/5">
                        <td className="px-3 py-2 font-mono">
                          <span
                            className={cn(
                              'inline-block px-1.5 py-0.5 rounded text-xs',
                              GROUP_COLORS[g.index % GROUP_COLORS.length],
                            )}
                          >
                            ${g.index + 1}
                          </span>
                        </td>
                        <td className="px-3 py-2 font-mono text-neon-cyan">
                          {g.name ?? '—'}
                        </td>
                        <td className="px-3 py-2 font-mono text-slate-200">
                          {g.value || <span className="text-slate-500">（空）</span>}
                        </td>
                        <td className="px-3 py-2 font-mono text-slate-400 text-xs">
                          {g.start} - {g.end}
                        </td>
                      </tr>
                    ))
                  ),
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium text-slate-400 uppercase tracking-wide flex items-center gap-1.5">
            <ArrowRightLeft size={12} />
            替换文本
          </label>
          <input
            type="text"
            value={replacement}
            onChange={(e) => updateConfig(configId, { replacement: e.target.value })}
            placeholder="例如: $1@$2.com 或 $<name>"
            className="input code-input"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium text-slate-400 uppercase tracking-wide">
            替换预览
            {replaceResult && replaceResult.success && (
              <span className="ml-2 normal-case text-emerald-400 text-[11px] font-normal">
                （已替换 {replaceResult.replaceCount} 处）
              </span>
            )}
          </label>
          <div className="input code-input min-h-[42px] overflow-auto whitespace-pre-wrap break-words scrollbar">
            {replaceResult?.error ? (
              <span className="text-red-400 text-sm">{replaceResult.error}</span>
            ) : replaceResult?.result !== undefined ? (
              <span>{replaceResult.result}</span>
            ) : (
              <span className="text-slate-500">（等待输入...）</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

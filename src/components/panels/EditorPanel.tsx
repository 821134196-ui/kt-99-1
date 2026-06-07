import { useMemo, useRef, useState, useEffect } from 'react';
import { AlertCircle, Code2 } from 'lucide-react';
import { useRegexStore } from '@/store/useRegexStore';
import { parse, tokenize } from '@/core/parser';
import type { Token, TokenType } from '@/types';
import { cn } from '@/utils';

const TOKEN_CLASS_MAP: Record<TokenType, string> = {
  literal: 'token-literal',
  character_class: 'token-charclass',
  any: 'token-literal',
  start: 'token-anchor',
  end: 'token-anchor',
  quantifier: 'token-quantifier',
  alternation: 'token-alternation',
  group_start: 'token-group',
  group_end: 'token-group',
  group_capture: 'token-group',
  group_non_capture: 'token-group',
  group_lookahead: 'token-group',
  group_lookbehind: 'token-group',
  group_name: 'token-group',
  escape: 'token-escape',
  backreference: 'token-escape',
  word_boundary: 'token-anchor',
  non_word_boundary: 'token-anchor',
  digit: 'token-escape',
  whitespace: 'token-escape',
  word: 'token-escape',
};

const FLAGS: Array<{ key: string; label: string; desc: string }> = [
  { key: 'g', label: 'g', desc: '全局匹配' },
  { key: 'i', label: 'i', desc: '忽略大小写' },
  { key: 'm', label: 'm', desc: '多行模式' },
  { key: 'u', label: 'u', desc: 'Unicode 模式' },
];

function renderHighlighted(tokens: Token[] | undefined, pattern: string, errorPos?: number) {
  if (!tokens || tokens.length === 0) {
    return <span>{pattern}</span>;
  }
  const parts: JSX.Element[] = [];
  let cursor = 0;
  tokens.forEach((t, i) => {
    if (t.position > cursor) {
      parts.push(<span key={`gap-${i}`}>{pattern.slice(cursor, t.position)}</span>);
    }
    const className = TOKEN_CLASS_MAP[t.type] ?? 'token-literal';
    parts.push(
      <span key={t.position} className={className}>
        {t.value}
      </span>,
    );
    cursor = t.position + t.length;
  });
  if (cursor < pattern.length) {
    if (errorPos !== undefined && errorPos >= cursor && errorPos <= pattern.length) {
      const before = pattern.slice(cursor, errorPos);
      const err = pattern.slice(errorPos, errorPos + 1) || pattern.slice(errorPos);
      const after = pattern.slice(errorPos + 1);
      if (before) parts.push(<span key="err-before">{before}</span>);
      if (err) parts.push(<span key="err" className="token-error">{err}</span>);
      if (after) parts.push(<span key="err-after">{after}</span>);
    } else {
      parts.push(<span key="tail">{pattern.slice(cursor)}</span>);
    }
  }
  return <>{parts}</>;
}

export default function EditorPanel() {
  const activeConfig = useRegexStore((s) => s.getActiveConfig());
  const updateConfig = useRegexStore((s) => s.updateConfig);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState(false);

  const pattern = activeConfig?.pattern ?? '';
  const flags = activeConfig?.flags ?? [];
  const configId = activeConfig?.id;

  const { tokens, error } = useMemo(() => {
    if (!pattern) return { tokens: undefined, error: undefined };
    const lex = tokenize(pattern);
    const parsed = parse(pattern);
    return { tokens: lex.tokens, error: parsed.error };
  }, [pattern]);

  useEffect(() => {
    if (highlightRef.current && inputRef.current) {
      highlightRef.current.scrollTop = inputRef.current.scrollTop;
      highlightRef.current.scrollLeft = inputRef.current.scrollLeft;
    }
  }, [pattern]);

  if (!activeConfig || !configId) {
    return (
      <div className="panel p-5">
        <div className="text-slate-400 text-sm">未选择正则配置</div>
      </div>
    );
  }

  const toggleFlag = (key: string) => {
    const next = flags.includes(key) ? flags.filter((f) => f !== key) : [...flags, key];
    updateConfig(configId, { flags: next });
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    updateConfig(configId, { pattern: e.target.value });
  };

  const handleScroll = () => {
    if (highlightRef.current && inputRef.current) {
      highlightRef.current.scrollTop = inputRef.current.scrollTop;
      highlightRef.current.scrollLeft = inputRef.current.scrollLeft;
    }
  };

  return (
    <div className="panel p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Code2 size={16} className="text-neon-cyan" />
          <h3 className="panel-title">正则编辑器</h3>
        </div>
        <div className="flex items-center gap-1.5">
          {FLAGS.map((f) => (
            <button
              key={f.key}
              type="button"
              title={f.desc}
              onClick={() => toggleFlag(f.key)}
              className={cn(
                'chip font-mono',
                flags.includes(f.key) ? 'chip-active' : 'chip-inactive',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <div
          ref={highlightRef}
          className={cn(
            'input code-input absolute inset-0 overflow-hidden pointer-events-none whitespace-pre-wrap break-words',
            focused && 'border-neon-cyan/40 shadow-glow',
            'min-h-[120px]',
          )}
          aria-hidden
        >
          {pattern ? renderHighlighted(tokens, pattern, error?.position) : '\u200B'}
        </div>
        <textarea
          ref={inputRef}
          value={pattern}
          onChange={handleInput}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onScroll={handleScroll}
          spellCheck={false}
          placeholder="在此输入正则表达式，例如: (\w+)@(\w+)\.(\w+)"
          className="input code-input relative bg-transparent text-transparent caret-neon-cyan resize-y min-h-[120px]"
          style={{ caretColor: '#22d3ee' }}
        />
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl bg-red-500/10 border border-red-500/30 px-3 py-2.5 text-sm animate-fade-in">
          <AlertCircle size={16} className="text-red-400 mt-0.5 shrink-0" />
          <div className="flex-1">
            <div className="font-medium text-red-300">解析错误</div>
            <div className="text-red-400/90 text-xs mt-0.5">
              位置 {error.position}：{error.message}
              {error.expected ? `（期望：${error.expected}）` : ''}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
        <span>字符数：{pattern.length}</span>
        <span>标志：{flags.length > 0 ? flags.join(', ') : '无'}</span>
        <span>Token：{tokens?.length ?? 0}</span>
      </div>
    </div>
  );
}

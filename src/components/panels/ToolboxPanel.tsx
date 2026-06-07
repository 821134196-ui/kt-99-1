import { useMemo, useState } from 'react';
import {
  Wrench,
  Copy,
  Check,
  ShieldCheck,
  ArrowLeftRight,
  Code,
  Layers,
  ChevronDown,
} from 'lucide-react';
import { useRegexStore } from '@/store/useRegexStore';
import { templates, codeGenerators } from '@/core/templates';
import type { Template, CodeGenerator } from '@/core/templates/types';
import { escapeRegex, unescapeRegex } from '@/utils/escape';
import { cn } from '@/utils';

const CATEGORY_LABELS: Record<string, string> = {
  validation: '验证',
  extraction: '提取',
  formatting: '格式化',
};

const CATEGORY_ICONS: Record<string, typeof ShieldCheck> = {
  validation: ShieldCheck,
  extraction: Layers,
  formatting: ArrowLeftRight,
};

function TemplateCard({
  tpl,
  onApply,
}: {
  tpl: Template;
  onApply: (t: Template) => void;
}) {
  const Icon = CATEGORY_ICONS[tpl.category] ?? Layers;
  return (
    <button
      type="button"
      onClick={() => onApply(tpl)}
      className="group text-left rounded-xl border border-white/10 bg-white/[0.03] p-3 hover:bg-white/[0.06] hover:border-neon-cyan/30 transition-all duration-150"
    >
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5 w-7 h-7 shrink-0 rounded-lg bg-neon-cyan/10 border border-neon-cyan/30 flex items-center justify-center text-neon-cyan group-hover:shadow-glow transition-shadow">
          <Icon size={14} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-medium text-slate-100 truncate">{tpl.name}</span>
            <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-slate-400 shrink-0">
              {CATEGORY_LABELS[tpl.category] ?? tpl.category}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400 line-clamp-2">{tpl.description}</p>
          <code className="mt-1.5 block font-mono text-[11px] text-neon-cyan/90 bg-ink-950/60 rounded-md px-2 py-1 truncate">
            {tpl.pattern}
          </code>
        </div>
      </div>
    </button>
  );
}

export default function ToolboxPanel() {
  const activeConfig = useRegexStore((s) => s.getActiveConfig());
  const updateConfig = useRegexStore((s) => s.updateConfig);

  const [escapeInput, setEscapeInput] = useState('');
  const [unescapeInput, setUnescapeInput] = useState('');
  const [copyStates, setCopyStates] = useState<Record<string, boolean>>({});
  const [codeLang, setCodeLang] = useState(codeGenerators[0]?.language ?? 'javascript');

  const pattern = activeConfig?.pattern ?? '';
  const flags = activeConfig?.flags ?? [];
  const configId = activeConfig?.id;

  const escapedOut = useMemo(() => escapeRegex(escapeInput), [escapeInput]);
  const unescapedOut = useMemo(() => unescapeRegex(unescapeInput), [unescapeInput]);

  const currentGenerator: CodeGenerator | undefined = useMemo(
    () => codeGenerators.find((g) => g.language === codeLang),
    [codeLang],
  );

  const generatedCode = useMemo(() => {
    if (!currentGenerator) return '';
    return currentGenerator.generate(pattern, flags);
  }, [pattern, flags.join('|'), currentGenerator]);

  const applyTemplate = (t: Template) => {
    if (!configId) return;
    updateConfig(configId, {
      pattern: t.pattern,
      flags: t.flags ?? [],
      testText: t.example,
    });
  };

  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyStates((p) => ({ ...p, [key]: true }));
      setTimeout(() => {
        setCopyStates((p) => ({ ...p, [key]: false }));
      }, 1500);
    } catch {
      // ignore
    }
  };

  if (!activeConfig || !configId) {
    return (
      <div className="panel p-5">
        <div className="text-slate-400 text-sm">未选择正则配置</div>
      </div>
    );
  }

  return (
    <div className="panel p-5 flex flex-col gap-5">
      <div className="flex items-center gap-2">
        <Wrench size={16} className="text-neon-amber" />
        <h3 className="panel-title">工具箱</h3>
      </div>

      <section className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <Layers size={14} className="text-neon-cyan" />
          <span className="text-xs font-medium text-slate-300 uppercase tracking-wide">
            常用模板
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 max-h-[300px] overflow-auto scrollbar pr-1">
          {templates.map((t) => (
            <TemplateCard key={t.id} tpl={t} onApply={applyTemplate} />
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300 uppercase tracking-wide flex items-center gap-1.5">
              <ArrowLeftRight size={13} className="text-neon-cyan" />
              转义正则
            </span>
            <button
              type="button"
              onClick={() => copy('esc', escapedOut)}
              className="btn-ghost !p-1.5 rounded-md"
              title="复制结果"
            >
              {copyStates['esc'] ? (
                <Check size={14} className="text-emerald-400" />
              ) : (
                <Copy size={14} />
              )}
            </button>
          </div>
          <textarea
            value={escapeInput}
            onChange={(e) => setEscapeInput(e.target.value)}
            placeholder="输入要转义的原始文本..."
            className="input code-input resize-y min-h-[60px]"
            spellCheck={false}
          />
          <div className="input code-input min-h-[60px] bg-ink-950/70 overflow-auto whitespace-pre-wrap break-words scrollbar">
            {escapedOut || <span className="text-slate-500">（结果将显示在此处）</span>}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300 uppercase tracking-wide flex items-center gap-1.5">
              <ArrowLeftRight size={13} className="text-neon-rose" />
              反转义正则
            </span>
            <button
              type="button"
              onClick={() => copy('unesc', unescapedOut)}
              className="btn-ghost !p-1.5 rounded-md"
              title="复制结果"
            >
              {copyStates['unesc'] ? (
                <Check size={14} className="text-emerald-400" />
              ) : (
                <Copy size={14} />
              )}
            </button>
          </div>
          <textarea
            value={unescapeInput}
            onChange={(e) => setUnescapeInput(e.target.value)}
            placeholder="输入包含转义符的正则..."
            className="input code-input resize-y min-h-[60px]"
            spellCheck={false}
          />
          <div className="input code-input min-h-[60px] bg-ink-950/70 overflow-auto whitespace-pre-wrap break-words scrollbar">
            {unescapedOut || <span className="text-slate-500">（结果将显示在此处）</span>}
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-300 uppercase tracking-wide flex items-center gap-1.5">
            <Code size={13} className="text-neon-violet" />
            代码生成
          </span>
          <div className="relative">
            <select
              value={codeLang}
              onChange={(e) => setCodeLang(e.target.value)}
              className="appearance-none bg-white/5 border border-white/10 rounded-lg pl-2.5 pr-7 py-1 text-xs text-slate-200 focus:border-neon-cyan/40 focus:shadow-glow outline-none cursor-pointer"
            >
              {codeGenerators.map((g) => (
                <option key={g.language} value={g.language} className="bg-ink-900">
                  {g.languageLabel}
                </option>
              ))}
            </select>
            <ChevronDown
              size={13}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
          </div>
        </div>
        <div className="relative rounded-xl border border-white/10 bg-ink-950/80 overflow-hidden">
          <pre className="p-3 text-xs font-mono leading-relaxed text-slate-200 overflow-auto scrollbar max-h-[200px]">
            <code>{generatedCode || <span className="text-slate-500">// 请输入正则表达式以生成代码</span>}</code>
          </pre>
          <button
            type="button"
            onClick={() => copy('code', generatedCode)}
            className={cn(
              'absolute top-2 right-2 btn-ghost !p-1.5 rounded-md',
              copyStates['code'] && 'text-emerald-400',
            )}
            title="复制代码"
          >
            {copyStates['code'] ? <Check size={14} /> : <Copy size={14} />}
          </button>
        </div>
      </section>
    </div>
  );
}

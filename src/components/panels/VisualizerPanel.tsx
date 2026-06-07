import { useMemo, useState } from 'react';
import { GitBranch, Workflow, ChevronRight, AlertCircle } from 'lucide-react';
import { useRegexStore } from '@/store/useRegexStore';
import { parse } from '@/core/parser';
import {
  buildSyntaxTreeData,
  buildRailroadData,
  type SyntaxTreeNode,
  type RailroadNode,
} from '@/core/visualizer';
import { cn } from '@/utils';

const NODE_TYPE_COLORS: Record<string, string> = {
  root: 'text-neon-cyan border-neon-cyan/40 bg-neon-cyan/10',
  sequence: 'text-slate-300 border-white/10 bg-white/5',
  alternation: 'text-neon-rose border-neon-rose/40 bg-neon-rose/10',
  literal: 'text-emerald-400 border-emerald-400/30 bg-emerald-400/10',
  any: 'text-amber-400 border-amber-400/30 bg-amber-400/10',
  character_class: 'text-violet-400 border-violet-400/30 bg-violet-400/10',
  group: 'text-neon-amber border-neon-amber/40 bg-neon-amber/10',
  quantifier: 'text-neon-rose border-neon-rose/40 bg-neon-rose/10',
  anchor: 'text-emerald-400 border-emerald-400/30 bg-emerald-400/10',
  escape: 'text-neon-cyan border-neon-cyan/40 bg-neon-cyan/10',
  backreference: 'text-neon-cyan border-neon-cyan/40 bg-neon-cyan/10',
  empty: 'text-slate-500 border-white/5 bg-white/5',
};

function SyntaxTreeView({ node }: { node: SyntaxTreeNode }) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ [node.id]: true });

  const toggle = (id: string) => {
    setExpanded((p) => ({ ...p, [id]: !p[id] }));
  };

  const renderNode = (n: SyntaxTreeNode, depth = 0): JSX.Element => {
    const hasChildren = n.children.length > 0;
    const isOpen = expanded[n.id] ?? true;
    const colorClass = NODE_TYPE_COLORS[n.type] ?? NODE_TYPE_COLORS.empty;

    return (
      <div key={n.id} className="select-none">
        <div
          className="flex items-center gap-1.5 py-1 group"
          style={{ paddingLeft: depth * 18 }}
        >
          {hasChildren ? (
            <button
              type="button"
              onClick={() => toggle(n.id)}
              className="w-5 h-5 flex items-center justify-center rounded hover:bg-white/10 text-slate-400"
            >
              <ChevronRight
                size={14}
                className={cn('transition-transform', isOpen && 'rotate-90')}
              />
            </button>
          ) : (
            <span className="w-5 h-5 flex items-center justify-center text-slate-600">
              <ChevronRight size={14} className="opacity-30" />
            </span>
          )}
          <span
            className={cn(
              'inline-flex items-center px-2 py-0.5 rounded-md border text-xs font-mono',
              colorClass,
            )}
          >
            {n.label}
          </span>
        </div>
        {hasChildren && isOpen && (
          <div className="ml-2 border-l border-white/5">
            {n.children.map((c) => renderNode(c, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="rounded-xl border border-white/10 bg-ink-950/50 p-3 overflow-auto scrollbar max-h-[420px]">
      {renderNode(node)}
    </div>
  );
}

const TERMINAL_W = 56;
const TERMINAL_H = 32;
const H_GAP = 24;
const V_GAP = 20;
const CURVE = 8;

function measureNode(node: RailroadNode): { w: number; h: number } {
  switch (node.type) {
    case 'terminal': {
      const labelLen = Math.max(node.label.length, 1);
      const w = Math.max(TERMINAL_W, labelLen * 9 + 18);
      return { w, h: TERMINAL_H };
    }
    case 'start':
    case 'end':
      return { w: 20, h: TERMINAL_H };
    case 'sequence': {
      if (node.items.length === 0) return { w: 20, h: TERMINAL_H };
      const items = node.items.map(measureNode);
      const w = items.reduce((s, it) => s + it.w, 0) + (node.items.length - 1) * H_GAP;
      const h = Math.max(...items.map((it) => it.h));
      return { w, h };
    }
    case 'choice': {
      if (node.items.length === 0) return { w: 20, h: TERMINAL_H };
      const items = node.items.map(measureNode);
      const w = Math.max(...items.map((it) => it.w));
      const h = items.reduce((s, it) => s + it.h, 0) + (node.items.length - 1) * V_GAP;
      return { w, h };
    }
    case 'optional':
    case 'oneOrMore':
    case 'zeroOrMore':
    case 'repeat': {
      const inner = measureNode(node.item);
      return { w: inner.w + H_GAP * 2, h: inner.h + V_GAP * 1.5 };
    }
    case 'group': {
      const inner = measureNode(node.item);
      return { w: inner.w + 28, h: inner.h + 18 };
    }
    default:
      return { w: TERMINAL_W, h: TERMINAL_H };
  }
}

function drawNode(
  node: RailroadNode,
  x: number,
  y: number,
  opts: { w: number; h: number },
): JSX.Element {
  const elements: JSX.Element[] = [];
  const cy = y + opts.h / 2;

  switch (node.type) {
    case 'terminal': {
      elements.push(
        <g key={`t-${node.id}`}>
          <rect
            x={x}
            y={cy - TERMINAL_H / 2}
            width={opts.w}
            height={TERMINAL_H}
            rx={6}
            fill="rgba(34, 211, 238, 0.1)"
            stroke="rgba(34, 211, 238, 0.5)"
            strokeWidth={1.5}
          />
          <text
            x={x + opts.w / 2}
            y={cy + 4}
            textAnchor="middle"
            fontFamily="JetBrains Mono, monospace"
            fontSize={12}
            fill="#22d3ee"
          >
            {node.label}
          </text>
        </g>,
      );
      break;
    }
    case 'start': {
      elements.push(
        <circle key={`s-${node.id}`} cx={x + 10} cy={cy} r={8} fill="#10b981" />,
      );
      break;
    }
    case 'end': {
      elements.push(
        <g key={`e-${node.id}`}>
          <circle cx={x + 10} cy={cy} r={8} fill="none" stroke="#ec4899" strokeWidth={2} />
          <circle cx={x + 10} cy={cy} r={4} fill="#ec4899" />
        </g>,
      );
      break;
    }
    case 'sequence': {
      let cx = x;
      node.items.forEach((it, i) => {
        const m = measureNode(it);
        elements.push(drawNode(it, cx, cy - m.h / 2, m));
        cx += m.w;
        if (i < node.items.length - 1) {
          elements.push(
            <line
              key={`ln-${node.id}-${i}`}
              x1={cx}
              y1={cy}
              x2={cx + H_GAP}
              y2={cy}
              stroke="rgba(255,255,255,0.3)"
              strokeWidth={1.5}
            />,
          );
          cx += H_GAP;
        }
      });
      break;
    }
    case 'choice': {
      let cyOffset = y;
      node.items.forEach((it, i) => {
        const m = measureNode(it);
        const itemX = x + (opts.w - m.w) / 2;
        const itemY = cyOffset;
        elements.push(drawNode(it, itemX, itemY, m));

        const itemCenterY = itemY + m.h / 2;

        elements.push(
          <path
            key={`ch-in-${node.id}-${i}`}
            d={`M ${x} ${cy} Q ${x + CURVE} ${cy} ${x + CURVE} ${itemCenterY} L ${itemX} ${itemCenterY}`}
            fill="none"
            stroke="rgba(167, 139, 250, 0.4)"
            strokeWidth={1.5}
          />,
        );
        elements.push(
          <path
            key={`ch-out-${node.id}-${i}`}
            d={`M ${itemX + m.w} ${itemCenterY} L ${x + opts.w - CURVE} ${itemCenterY} Q ${x + opts.w} ${itemCenterY} ${x + opts.w} ${cy}`}
            fill="none"
            stroke="rgba(167, 139, 250, 0.4)"
            strokeWidth={1.5}
          />,
        );
        cyOffset += m.h + V_GAP;
      });
      break;
    }
    case 'optional':
    case 'zeroOrMore':
    case 'oneOrMore':
    case 'repeat': {
      const innerM = measureNode(node.item);
      const innerX = x + H_GAP;
      const innerY = y + V_GAP * 0.75;
      elements.push(drawNode(node.item, innerX, innerY, innerM));

      const topY = y + V_GAP * 0.35;
      const botY = innerY + innerM.h / 2;
      const leftX = x + H_GAP * 0.5;
      const rightX = x + opts.w - H_GAP * 0.5;
      const innerLeft = innerX;
      const innerRight = innerX + innerM.w;

      if (node.type === 'optional' || node.type === 'zeroOrMore') {
        elements.push(
          <path
            key={`top-${node.id}`}
            d={`M ${leftX} ${botY} Q ${leftX} ${topY} ${innerLeft} ${topY} L ${innerRight} ${topY} Q ${rightX} ${topY} ${rightX} ${botY}`}
            fill="none"
            stroke="rgba(245, 158, 11, 0.4)"
            strokeWidth={1.5}
            strokeDasharray={node.type === 'optional' ? '4 3' : undefined}
          />,
        );
      }
      if (node.type === 'oneOrMore' || node.type === 'zeroOrMore' || node.type === 'repeat') {
        const loopY = innerY + innerM.h + V_GAP * 0.25;
        elements.push(
          <path
            key={`bot-${node.id}`}
            d={`M ${innerRight} ${botY} Q ${rightX} ${botY} ${rightX} ${loopY} L ${leftX} ${loopY} Q ${leftX} ${botY} ${innerLeft} ${botY}`}
            fill="none"
            stroke="rgba(236, 72, 153, 0.4)"
            strokeWidth={1.5}
          />,
        );
      }
      if (node.type === 'repeat') {
        const label = `${node.min},${node.max === Infinity ? '∞' : node.max}`;
        elements.push(
          <text
            key={`lbl-${node.id}`}
            x={x + opts.w / 2}
            y={y + 10}
            textAnchor="middle"
            fontFamily="JetBrains Mono, monospace"
            fontSize={10}
            fill="#f59e0b"
          >
            {`{${label}}`}
          </text>,
        );
      }
      elements.push(
        <line key={`il-${node.id}`} x1={leftX} y1={botY} x2={innerLeft} y2={botY} stroke="rgba(255,255,255,0.3)" strokeWidth={1.5} />,
        <line key={`ir-${node.id}`} x1={innerRight} y1={botY} x2={rightX} y2={botY} stroke="rgba(255,255,255,0.3)" strokeWidth={1.5} />,
      );
      break;
    }
    case 'group': {
      const innerM = measureNode(node.item);
      const innerX = x + 14;
      const innerY = y + 9;
      elements.push(drawNode(node.item, innerX, innerY, innerM));
      const color =
        node.groupType === 'capture'
          ? 'rgba(245, 158, 11, 0.5)'
          : 'rgba(167, 139, 250, 0.5)';
      elements.push(
        <rect
          key={`gr-${node.id}`}
          x={x + 4}
          y={y + 2}
          width={opts.w - 8}
          height={opts.h - 4}
          rx={8}
          fill="transparent"
          stroke={color}
          strokeWidth={1.5}
          strokeDasharray="4 3"
        />,
      );
      if (node.groupName) {
        elements.push(
          <text
            key={`gn-${node.id}`}
            x={x + 12}
            y={y + 14}
            fontFamily="JetBrains Mono, monospace"
            fontSize={10}
            fill="#a78bfa"
          >
            {node.groupName}
          </text>,
        );
      }
      break;
    }
  }

  return <g key={`ng-${node.id}`}>{elements}</g>;
}

function RailroadView({ root }: { root: RailroadNode }) {
  const size = useMemo(() => measureNode(root), [root]);
  const pad = 24;
  const w = size.w + pad * 2;
  const h = size.h + pad * 2;

  return (
    <div className="rounded-xl border border-white/10 bg-ink-950/50 p-2 overflow-auto scrollbar max-h-[420px]">
      <svg
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        className="block"
        style={{ minWidth: '100%' }}
      >
        {drawNode(root, pad, pad, size)}
      </svg>
    </div>
  );
}

type TabKey = 'tree' | 'railroad';

export default function VisualizerPanel() {
  const activeConfig = useRegexStore((s) => s.getActiveConfig());
  const [tab, setTab] = useState<TabKey>('tree');

  const pattern = activeConfig?.pattern ?? '';

  const { parseOk, ast, syntaxTree, railroad } = useMemo(() => {
    if (!pattern) {
      return { parseOk: false, ast: undefined, syntaxTree: undefined, railroad: undefined };
    }
    const p = parse(pattern);
    if (!p.success || !p.ast) {
      return { parseOk: false, ast: undefined, syntaxTree: undefined, railroad: undefined };
    }
    return {
      parseOk: true,
      ast: p.ast,
      syntaxTree: buildSyntaxTreeData(p.ast),
      railroad: buildRailroadData(p.ast),
    };
  }, [pattern]);

  if (!activeConfig) {
    return (
      <div className="panel p-5">
        <div className="text-slate-400 text-sm">未选择正则配置</div>
      </div>
    );
  }

  return (
    <div className="panel p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <GitBranch size={16} className="text-neon-emerald" />
          <h3 className="panel-title">可视化</h3>
        </div>
        <div className="flex items-center gap-1 p-0.5 rounded-full bg-white/5 border border-white/10">
          <button
            type="button"
            onClick={() => setTab('tree')}
            className={cn(
              'chip !border-0 !px-3',
              tab === 'tree' ? 'chip-active' : 'chip-inactive',
            )}
          >
            <GitBranch size={13} />
            语法树
          </button>
          <button
            type="button"
            onClick={() => setTab('railroad')}
            className={cn(
              'chip !border-0 !px-3',
              tab === 'railroad' ? 'chip-active' : 'chip-inactive',
            )}
          >
            <Workflow size={13} />
            Railroad
          </button>
        </div>
      </div>

      {!parseOk && pattern && (
        <div className="flex items-start gap-2 rounded-xl bg-amber-500/10 border border-amber-500/30 px-3 py-2.5 text-sm animate-fade-in">
          <AlertCircle size={16} className="text-amber-400 mt-0.5 shrink-0" />
          <div className="text-amber-300">
            正则表达式解析失败，暂时无法展示可视化视图
          </div>
        </div>
      )}

      {!pattern && (
        <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center text-slate-500 text-sm">
          请输入正则表达式以查看可视化
        </div>
      )}

      {parseOk && syntaxTree && tab === 'tree' && <SyntaxTreeView node={syntaxTree} />}
      {parseOk && railroad && tab === 'railroad' && <RailroadView root={railroad} />}
    </div>
  );
}

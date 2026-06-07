import type { ASTNode, ASTNodeType } from '../../types';

export interface SyntaxTreeNode {
  id: string;
  label: string;
  type: ASTNodeType;
  children: SyntaxTreeNode[];
}

let nodeIdCounter = 0;

const generateNodeId = (): string => {
  nodeIdCounter += 1;
  return `node-${nodeIdCounter}`;
};

const resetNodeIdCounter = (): void => {
  nodeIdCounter = 0;
};

const getNodeLabel = (node: ASTNode): string => {
  switch (node.type) {
    case 'root':
      return 'Root';
    case 'sequence':
      return 'Sequence';
    case 'alternation':
      return 'Alternation';
    case 'literal':
      return node.value ? `Literal: "${node.value}"` : 'Literal';
    case 'any':
      return 'Any Character (.)';
    case 'character_class': {
      const prefix = node.negate ? 'Negated ' : '';
      return `${prefix}Character Class: [${node.value ?? ''}]`;
    }
    case 'group': {
      const typeLabel: Record<string, string> = {
        capture: 'Capture Group',
        nonCapture: 'Non-Capturing Group',
        lookahead: 'Positive Lookahead',
        negativeLookahead: 'Negative Lookahead',
        lookbehind: 'Positive Lookbehind',
        negativeLookbehind: 'Negative Lookbehind',
      };
      const baseLabel = typeLabel[node.groupType ?? 'capture'] ?? 'Group';
      return node.groupName ? `${baseLabel}: ${node.groupName}` : baseLabel;
    }
    case 'quantifier': {
      const { min, max, greedy } = node.quantifier ?? { min: 0, max: Infinity, greedy: true };
      let quantifierStr = '';
      if (min === 0 && max === 1) quantifierStr = '?';
      else if (min === 0 && max === Infinity) quantifierStr = '*';
      else if (min === 1 && max === Infinity) quantifierStr = '+';
      else if (max === Infinity) quantifierStr = `{${min},}`;
      else if (min === max) quantifierStr = `{${min}}`;
      else quantifierStr = `{${min},${max}}`;
      const greedyLabel = greedy ? '' : ' (non-greedy)';
      return `Quantifier: ${quantifierStr}${greedyLabel}`;
    }
    case 'anchor': {
      const anchorLabels: Record<string, string> = {
        start: 'Start Anchor (^)',
        end: 'End Anchor ($)',
        wordBoundary: 'Word Boundary (\\b)',
        nonWordBoundary: 'Non-Word Boundary (\\B)',
      };
      return anchorLabels[node.anchorType ?? 'start'] ?? 'Anchor';
    }
    case 'escape':
      return node.value ? `Escape: \\${node.value}` : 'Escape';
    case 'backreference':
      return node.value ? `Backreference: \\${node.value}` : 'Backreference';
    case 'empty':
      return 'Empty';
    default:
      return node.type;
  }
};

const buildSyntaxTreeNode = (node: ASTNode): SyntaxTreeNode => {
  const id = generateNodeId();
  const label = getNodeLabel(node);
  const children = node.children.map(buildSyntaxTreeNode);
  return { id, label, type: node.type, children };
};

export const buildSyntaxTreeData = (ast: ASTNode): SyntaxTreeNode => {
  resetNodeIdCounter();
  return buildSyntaxTreeNode(ast);
};

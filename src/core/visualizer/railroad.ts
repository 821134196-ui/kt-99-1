import type { ASTNode } from '../../types';

export type RailroadNodeType =
  | 'terminal'
  | 'sequence'
  | 'choice'
  | 'optional'
  | 'oneOrMore'
  | 'zeroOrMore'
  | 'repeat'
  | 'group'
  | 'start'
  | 'end';

export interface RailroadBaseNode {
  id: string;
  type: RailroadNodeType;
}

export interface RailroadTerminalNode extends RailroadBaseNode {
  type: 'terminal';
  label: string;
  negate?: boolean;
}

export interface RailroadSequenceNode extends RailroadBaseNode {
  type: 'sequence';
  items: RailroadNode[];
}

export interface RailroadChoiceNode extends RailroadBaseNode {
  type: 'choice';
  items: RailroadNode[];
}

export interface RailroadOptionalNode extends RailroadBaseNode {
  type: 'optional';
  item: RailroadNode;
}

export interface RailroadOneOrMoreNode extends RailroadBaseNode {
  type: 'oneOrMore';
  item: RailroadNode;
}

export interface RailroadZeroOrMoreNode extends RailroadBaseNode {
  type: 'zeroOrMore';
  item: RailroadNode;
}

export interface RailroadRepeatNode extends RailroadBaseNode {
  type: 'repeat';
  item: RailroadNode;
  min: number;
  max: number;
}

export interface RailroadGroupNode extends RailroadBaseNode {
  type: 'group';
  item: RailroadNode;
  groupType: 'capture' | 'nonCapture' | 'lookahead' | 'negativeLookahead' | 'lookbehind' | 'negativeLookbehind';
  groupName?: string;
}

export interface RailroadStartNode extends RailroadBaseNode {
  type: 'start';
}

export interface RailroadEndNode extends RailroadBaseNode {
  type: 'end';
}

export type RailroadNode =
  | RailroadTerminalNode
  | RailroadSequenceNode
  | RailroadChoiceNode
  | RailroadOptionalNode
  | RailroadOneOrMoreNode
  | RailroadZeroOrMoreNode
  | RailroadRepeatNode
  | RailroadGroupNode
  | RailroadStartNode
  | RailroadEndNode;

let railroadIdCounter = 0;

const generateRailroadId = (): string => {
  railroadIdCounter += 1;
  return `rr-${railroadIdCounter}`;
};

const resetRailroadIdCounter = (): void => {
  railroadIdCounter = 0;
};

const wrapWithQuantifier = (item: RailroadNode, quantifier: ASTNode['quantifier']): RailroadNode => {
  if (!quantifier) return item;

  const { min, max } = quantifier;

  if (min === 0 && max === 1) {
    return { id: generateRailroadId(), type: 'optional', item };
  }
  if (min === 0 && max === Infinity) {
    return { id: generateRailroadId(), type: 'zeroOrMore', item };
  }
  if (min === 1 && max === Infinity) {
    return { id: generateRailroadId(), type: 'oneOrMore', item };
  }
  return { id: generateRailroadId(), type: 'repeat', item, min, max };
};

const buildRailroadFromAST = (node: ASTNode): RailroadNode => {
  switch (node.type) {
    case 'root': {
      const items: RailroadNode[] = [{ id: generateRailroadId(), type: 'start' }];
      if (node.children.length === 1) {
        items.push(buildRailroadFromAST(node.children[0]));
      } else if (node.children.length > 1) {
        items.push({
          id: generateRailroadId(),
          type: 'sequence',
          items: node.children.map(buildRailroadFromAST),
        });
      }
      items.push({ id: generateRailroadId(), type: 'end' });
      return { id: generateRailroadId(), type: 'sequence', items };
    }

    case 'sequence': {
      if (node.children.length === 0) {
        return { id: generateRailroadId(), type: 'terminal', label: 'ε' };
      }
      if (node.children.length === 1) {
        return buildRailroadFromAST(node.children[0]);
      }
      return {
        id: generateRailroadId(),
        type: 'sequence',
        items: node.children.map(buildRailroadFromAST),
      };
    }

    case 'alternation': {
      if (node.children.length === 0) {
        return { id: generateRailroadId(), type: 'terminal', label: 'ε' };
      }
      if (node.children.length === 1) {
        return buildRailroadFromAST(node.children[0]);
      }
      return {
        id: generateRailroadId(),
        type: 'choice',
        items: node.children.map(buildRailroadFromAST),
      };
    }

    case 'literal': {
      const terminal: RailroadTerminalNode = {
        id: generateRailroadId(),
        type: 'terminal',
        label: node.value ?? '',
      };
      return wrapWithQuantifier(terminal, node.quantifier);
    }

    case 'any': {
      const terminal: RailroadTerminalNode = {
        id: generateRailroadId(),
        type: 'terminal',
        label: '.',
      };
      return wrapWithQuantifier(terminal, node.quantifier);
    }

    case 'character_class': {
      const terminal: RailroadTerminalNode = {
        id: generateRailroadId(),
        type: 'terminal',
        label: `[${node.negate ? '^' : ''}${node.value ?? ''}]`,
        negate: node.negate,
      };
      return wrapWithQuantifier(terminal, node.quantifier);
    }

    case 'group': {
      let inner: RailroadNode;
      if (node.children.length === 0) {
        inner = { id: generateRailroadId(), type: 'terminal', label: 'ε' };
      } else if (node.children.length === 1) {
        inner = buildRailroadFromAST(node.children[0]);
      } else {
        inner = {
          id: generateRailroadId(),
          type: 'sequence',
          items: node.children.map(buildRailroadFromAST),
        };
      }
      const groupNode: RailroadGroupNode = {
        id: generateRailroadId(),
        type: 'group',
        item: inner,
        groupType: node.groupType ?? 'capture',
        groupName: node.groupName,
      };
      return wrapWithQuantifier(groupNode, node.quantifier);
    }

    case 'quantifier': {
      if (node.children.length === 0) {
        return { id: generateRailroadId(), type: 'terminal', label: 'ε' };
      }
      const child: RailroadNode = node.children.length === 1
        ? buildRailroadFromAST(node.children[0])
        : ({
            id: generateRailroadId(),
            type: 'sequence',
            items: node.children.map(buildRailroadFromAST),
          } as RailroadSequenceNode);
      return wrapWithQuantifier(child, node.quantifier);
    }

    case 'anchor': {
      const anchorLabels: Record<string, string> = {
        start: '^',
        end: '$',
        wordBoundary: '\\b',
        nonWordBoundary: '\\B',
      };
      const terminal: RailroadTerminalNode = {
        id: generateRailroadId(),
        type: 'terminal',
        label: anchorLabels[node.anchorType ?? 'start'] ?? '',
      };
      return wrapWithQuantifier(terminal, node.quantifier);
    }

    case 'escape': {
      const terminal: RailroadTerminalNode = {
        id: generateRailroadId(),
        type: 'terminal',
        label: node.value ? `\\${node.value}` : '\\',
      };
      return wrapWithQuantifier(terminal, node.quantifier);
    }

    case 'backreference': {
      const terminal: RailroadTerminalNode = {
        id: generateRailroadId(),
        type: 'terminal',
        label: node.value ? `\\${node.value}` : '\\',
      };
      return wrapWithQuantifier(terminal, node.quantifier);
    }

    case 'empty':
    default: {
      return { id: generateRailroadId(), type: 'terminal', label: 'ε' };
    }
  }
};

export const buildRailroadData = (ast: ASTNode): RailroadNode => {
  resetRailroadIdCounter();
  return buildRailroadFromAST(ast);
};

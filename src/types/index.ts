export interface RegexConfig {
  id: string;
  pattern: string;
  flags: string[];
  testText: string;
  replacement: string;
  label?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Tab {
  id: string;
  regexConfigId: string;
  title: string;
  active: boolean;
}

export interface HistoryItem {
  id: string;
  regexConfigId: string;
  timestamp: number;
}

export interface RegexMatch {
  index: number;
  match: string;
  groups: CaptureGroup[];
  length: number;
}

export interface CaptureGroup {
  index: number;
  name?: string;
  value: string;
  start: number;
  end: number;
}

export interface ParseResult {
  success: boolean;
  ast?: ASTNode;
  error?: ParseError;
  tokens?: Token[];
}

export interface ParseError {
  message: string;
  position: number;
  expected?: string;
}

export type TokenType =
  | 'literal'
  | 'character_class'
  | 'any'
  | 'start'
  | 'end'
  | 'quantifier'
  | 'alternation'
  | 'group_start'
  | 'group_end'
  | 'group_capture'
  | 'group_non_capture'
  | 'group_lookahead'
  | 'group_lookbehind'
  | 'group_name'
  | 'escape'
  | 'backreference'
  | 'word_boundary'
  | 'non_word_boundary'
  | 'digit'
  | 'whitespace'
  | 'word';

export interface Token {
  type: TokenType;
  value: string;
  position: number;
  length: number;
}

export type ASTNodeType =
  | 'root'
  | 'sequence'
  | 'alternation'
  | 'literal'
  | 'any'
  | 'character_class'
  | 'group'
  | 'quantifier'
  | 'anchor'
  | 'escape'
  | 'backreference'
  | 'empty';

export interface ASTNode {
  type: ASTNodeType;
  value?: string;
  children: ASTNode[];
  start: number;
  end: number;
  quantifier?: {
    min: number;
    max: number;
    greedy: boolean;
  };
  groupType?: 'capture' | 'nonCapture' | 'lookahead' | 'negativeLookahead' | 'lookbehind' | 'negativeLookbehind';
  groupName?: string;
  negate?: boolean;
  anchorType?: 'start' | 'end' | 'wordBoundary' | 'nonWordBoundary';
}

export interface Template {
  id: string;
  name: string;
  category: string;
  pattern: string;
  flags?: string[];
  description: string;
  example: string;
}

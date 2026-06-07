import type { ASTNode, ASTNodeType, Token, TokenType, ParseError } from '@/types';

export type { ASTNode, ASTNodeType, Token, TokenType, ParseError };

export interface CharacterRange {
  start: string;
  end: string;
}

export interface CharacterClassContent {
  negate: boolean;
  ranges: CharacterRange[];
  literals: string[];
  escapes: string[];
}

export function createASTNode(
  type: ASTNodeType,
  start: number,
  end: number,
  options: Partial<ASTNode> = {}
): ASTNode {
  return {
    type,
    start,
    end,
    children: options.children ?? [],
    value: options.value,
    quantifier: options.quantifier,
    groupType: options.groupType,
    groupName: options.groupName,
    negate: options.negate,
    anchorType: options.anchorType,
  };
}

export function createToken(
  type: TokenType,
  value: string,
  position: number,
  length: number
): Token {
  return { type, value, position, length };
}

export function createParseError(
  message: string,
  position: number,
  expected?: string
): ParseError {
  return { message, position, expected };
}

export const FLAGS = ['g', 'i', 'm', 'u'] as const;
export type ValidFlag = typeof FLAGS[number];

export function isValidFlag(flag: string): flag is ValidFlag {
  return FLAGS.includes(flag as ValidFlag);
}

export function parseFlags(flagsStr: string): { valid: ValidFlag[]; invalid: string[] } {
  const valid: ValidFlag[] = [];
  const invalid: string[] = [];
  
  for (const char of flagsStr) {
    if (isValidFlag(char)) {
      if (!valid.includes(char)) {
        valid.push(char);
      }
    } else {
      invalid.push(char);
    }
  }
  
  return { valid, invalid };
}

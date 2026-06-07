import type { ParseResult } from '@/types';
import { parseFlags } from './ast';
import { tokenize } from './lexer';
import { parseTokens } from './parser';

export * from './ast';
export { tokenize } from './lexer';
export { parseTokens } from './parser';

export function parse(pattern: string): ParseResult {
  const lexerResult = tokenize(pattern);
  
  if (lexerResult.error) {
    return {
      success: false,
      tokens: lexerResult.tokens,
      error: lexerResult.error,
    };
  }
  
  const parserResult = parseTokens(lexerResult.tokens);
  
  if (parserResult.error) {
    return {
      success: false,
      tokens: lexerResult.tokens,
      error: parserResult.error,
    };
  }
  
  return {
    success: true,
    tokens: lexerResult.tokens,
    ast: parserResult.ast,
  };
}

export function parsePatternWithFlags(input: string): {
  pattern: string;
  flags: string[];
  error?: string;
} {
  const trimmed = input.trim();
  
  if (!trimmed.startsWith('/')) {
    return { pattern: trimmed, flags: [] };
  }
  
  const lastSlashIndex = trimmed.lastIndexOf('/');
  if (lastSlashIndex === 0) {
    return {
      pattern: trimmed,
      flags: [],
      error: 'Missing closing delimiter',
    };
  }
  
  const pattern = trimmed.slice(1, lastSlashIndex);
  const flagsStr = trimmed.slice(lastSlashIndex + 1);
  
  const { valid, invalid } = parseFlags(flagsStr);
  
  if (invalid.length > 0) {
    return {
      pattern,
      flags: valid,
      error: `Invalid flags: ${invalid.join(', ')}`,
    };
  }
  
  return { pattern, flags: valid };
}

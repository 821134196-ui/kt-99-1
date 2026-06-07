import { createToken, createParseError, type Token, type TokenType, type ParseError } from './ast';

interface LexerResult {
  tokens: Token[];
  error?: ParseError;
}

interface LexerState {
  input: string;
  position: number;
  tokens: Token[];
}

const ESCAPE_MAP: Record<string, TokenType> = {
  'd': 'digit',
  'D': 'digit',
  'w': 'word',
  'W': 'word',
  's': 'whitespace',
  'S': 'whitespace',
  'b': 'word_boundary',
  'B': 'non_word_boundary',
};

function isDigit(char: string): boolean {
  return char >= '0' && char <= '9';
}

function isWordChar(char: string): boolean {
  return (char >= 'a' && char <= 'z') ||
         (char >= 'A' && char <= 'Z') ||
         (char >= '0' && char <= '9') ||
         char === '_';
}

function advance(state: LexerState, steps = 1): void {
  state.position += steps;
}

function addToken(state: LexerState, type: TokenType, value: string, startPos: number, length: number): void {
  state.tokens.push(createToken(type, value, startPos, length));
}

function handleEscape(state: LexerState): ParseError | undefined {
  const startPos = state.position;
  advance(state);
  
  if (state.position >= state.input.length) {
    return createParseError('Unexpected end of input after backslash', startPos, 'escape sequence');
  }
  
  const char = state.input.charAt(state.position);
  
  if (isDigit(char)) {
    let numStr = '';
    const numStart = state.position;
    while (state.position < state.input.length && isDigit(state.input.charAt(state.position))) {
      numStr += state.input.charAt(state.position);
      advance(state);
    }
    addToken(state, 'backreference', '\\' + numStr, startPos, state.position - startPos);
    return undefined;
  }
  
  if (char in ESCAPE_MAP) {
    advance(state);
    addToken(state, ESCAPE_MAP[char], '\\' + char, startPos, 2);
    return undefined;
  }
  
  if (char === 'c' && state.position + 1 < state.input.length) {
    const next = state.input.charAt(state.position + 1);
    if ((next >= 'a' && next <= 'z') || (next >= 'A' && next <= 'Z')) {
      advance(state, 2);
      addToken(state, 'escape', '\\c' + next, startPos, 3);
      return undefined;
    }
  }
  
  if (char === 'x' && state.position + 2 < state.input.length) {
    const h1 = state.input.charAt(state.position + 1);
    const h2 = state.input.charAt(state.position + 2);
    if (isHexDigit(h1) && isHexDigit(h2)) {
      advance(state, 3);
      addToken(state, 'escape', '\\x' + h1 + h2, startPos, 4);
      return undefined;
    }
  }
  
  if (char === 'u' && state.position + 4 < state.input.length) {
    let allHex = true;
    for (let i = 1; i <= 4; i++) {
      if (!isHexDigit(state.input.charAt(state.position + i))) {
        allHex = false;
        break;
      }
    }
    if (allHex) {
      advance(state, 5);
      addToken(state, 'escape', state.input.substring(startPos, state.position), startPos, state.position - startPos);
      return undefined;
    }
  }
  
  advance(state);
  addToken(state, 'escape', '\\' + char, startPos, 2);
  return undefined;
}

function isHexDigit(char: string): boolean {
  return (char >= '0' && char <= '9') ||
         (char >= 'a' && char <= 'f') ||
         (char >= 'A' && char <= 'F');
}

function handleCharacterClass(state: LexerState): ParseError | undefined {
  const startPos = state.position;
  advance(state);
  
  let negate = false;
  if (state.position < state.input.length && state.input.charAt(state.position) === '^') {
    negate = true;
    advance(state);
  }
  
  if (state.position < state.input.length && state.input.charAt(state.position) === ']') {
    advance(state);
  }
  
  while (state.position < state.input.length && state.input.charAt(state.position) !== ']') {
    const char = state.input.charAt(state.position);
    
    if (char === '\\') {
      const err = handleEscapeInClass(state);
      if (err) return err;
    } else {
      advance(state);
    }
  }
  
  if (state.position >= state.input.length) {
    return createParseError('Unterminated character class', startPos, ']');
  }
  
  advance(state);
  
  const value = state.input.substring(startPos, state.position);
  addToken(state, 'character_class', value, startPos, state.position - startPos);
  return undefined;
}

function handleEscapeInClass(state: LexerState): ParseError | undefined {
  advance(state);
  if (state.position >= state.input.length) {
    return createParseError('Unexpected end of input in character class', state.position - 1, 'escape sequence');
  }
  advance(state);
  return undefined;
}

function handleGroup(state: LexerState): ParseError | undefined {
  const startPos = state.position;
  advance(state);
  
  if (state.position < state.input.length && state.input.charAt(state.position) === '?') {
    advance(state);
    
    if (state.position < state.input.length) {
      const char = state.input.charAt(state.position);
      
      if (char === ':') {
        advance(state);
        addToken(state, 'group_non_capture', '(?:', startPos, 3);
        return undefined;
      }
      
      if (char === '=') {
        advance(state);
        addToken(state, 'group_lookahead', '(?=', startPos, 3);
        return undefined;
      }
      
      if (char === '!') {
        advance(state);
        addToken(state, 'group_lookahead', '(?!', startPos, 3);
        return undefined;
      }
      
      if (char === '<') {
        advance(state);
        if (state.position < state.input.length) {
          const lookbehindChar = state.input.charAt(state.position);
          if (lookbehindChar === '=') {
            advance(state);
            addToken(state, 'group_lookbehind', '(?<=', startPos, 4);
            return undefined;
          }
          if (lookbehindChar === '!') {
            advance(state);
            addToken(state, 'group_lookbehind', '(?<!', startPos, 4);
            return undefined;
          }
          if (isWordChar(lookbehindChar) || lookbehindChar === '\'') {
            return handleNamedGroup(state, startPos);
          }
        }
        return createParseError('Invalid group syntax', startPos, '=, !, or name');
      }
      
      if (isWordChar(char)) {
        state.position--;
        return handleNamedGroup(state, startPos);
      }
      
      return createParseError('Invalid group syntax', startPos, ':, =, !, <, or name');
    }
    
    return createParseError('Unexpected end of input in group', startPos, 'group type');
  }
  
  addToken(state, 'group_capture', '(', startPos, 1);
  return undefined;
}

function handleNamedGroup(state: LexerState, startPos: number): ParseError | undefined {
  const hasQuote = state.input.charAt(state.position) === '\'';
  const closeQuote = hasQuote ? '\'' : '>';
  
  advance(state);
  
  let name = '';
  while (state.position < state.input.length && state.input.charAt(state.position) !== closeQuote) {
    name += state.input.charAt(state.position);
    advance(state);
  }
  
  if (state.position >= state.input.length) {
    return createParseError('Unterminated named group', startPos, closeQuote);
  }
  
  if (!name) {
    return createParseError('Empty group name', startPos, 'group name');
  }
  
  advance(state);
  
  const value = state.input.substring(startPos, state.position);
  addToken(state, 'group_name', value, startPos, state.position - startPos);
  return undefined;
}

function handleQuantifier(state: LexerState): ParseError | undefined {
  const startPos = state.position;
  const char = state.input.charAt(state.position);
  
  if (char === '*' || char === '+' || char === '?') {
    advance(state);
  } else if (char === '{') {
    advance(state);
    
    while (state.position < state.input.length && isDigit(state.input.charAt(state.position))) {
      advance(state);
    }
    
    if (state.position < state.input.length && state.input.charAt(state.position) === ',') {
      advance(state);
      while (state.position < state.input.length && isDigit(state.input.charAt(state.position))) {
        advance(state);
      }
    }
    
    if (state.position >= state.input.length) {
      return createParseError('Unterminated quantifier', startPos, '}');
    }
    
    if (state.input.charAt(state.position) !== '}') {
      return createParseError('Invalid quantifier syntax', startPos, '}');
    }
    
    advance(state);
  }
  
  if (state.position < state.input.length && state.input.charAt(state.position) === '?') {
    advance(state);
  }
  
  const value = state.input.substring(startPos, state.position);
  addToken(state, 'quantifier', value, startPos, state.position - startPos);
  return undefined;
}

export function tokenize(input: string): LexerResult {
  const state: LexerState = {
    input,
    position: 0,
    tokens: [],
  };
  
  while (state.position < state.input.length) {
    const char = state.input.charAt(state.position);
    const startPos = state.position;
    
    if (char === '\\') {
      const err = handleEscape(state);
      if (err) return { tokens: state.tokens, error: err };
      continue;
    }
    
    if (char === '[') {
      const err = handleCharacterClass(state);
      if (err) return { tokens: state.tokens, error: err };
      continue;
    }
    
    if (char === '(') {
      const err = handleGroup(state);
      if (err) return { tokens: state.tokens, error: err };
      continue;
    }
    
    if (char === ')') {
      advance(state);
      addToken(state, 'group_end', ')', startPos, 1);
      continue;
    }
    
    if (char === '|') {
      advance(state);
      addToken(state, 'alternation', '|', startPos, 1);
      continue;
    }
    
    if (char === '^') {
      advance(state);
      addToken(state, 'start', '^', startPos, 1);
      continue;
    }
    
    if (char === '$') {
      advance(state);
      addToken(state, 'end', '$', startPos, 1);
      continue;
    }
    
    if (char === '.') {
      advance(state);
      addToken(state, 'any', '.', startPos, 1);
      continue;
    }
    
    if (char === '*' || char === '+' || char === '?' || char === '{') {
      const err = handleQuantifier(state);
      if (err) return { tokens: state.tokens, error: err };
      continue;
    }
    
    advance(state);
    addToken(state, 'literal', char, startPos, 1);
  }
  
  return { tokens: state.tokens };
}

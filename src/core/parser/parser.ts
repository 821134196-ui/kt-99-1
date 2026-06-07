import { createASTNode, createParseError, type ASTNode, type Token, type ParseError } from './ast';

interface ParserState {
  tokens: Token[];
  position: number;
}

interface ParserResult {
  ast?: ASTNode;
  error?: ParseError;
}

function current(state: ParserState): Token | undefined {
  return state.tokens[state.position];
}

function advance(state: ParserState, steps = 1): void {
  state.position += steps;
}

function isAtEnd(state: ParserState): boolean {
  return state.position >= state.tokens.length;
}

function parseQuantifier(value: string): { min: number; max: number; greedy: boolean } | undefined {
  let greedy = true;
  let v = value;
  
  if (v.endsWith('?')) {
    greedy = false;
    v = v.slice(0, -1);
  }
  
  if (v === '*') {
    return { min: 0, max: Infinity, greedy };
  }
  if (v === '+') {
    return { min: 1, max: Infinity, greedy };
  }
  if (v === '?') {
    return { min: 0, max: 1, greedy };
  }
  
  if (v.startsWith('{') && v.endsWith('}')) {
    const inner = v.slice(1, -1);
    const parts = inner.split(',');
    
    if (parts.length === 1) {
      const n = parseInt(parts[0], 10);
      if (!isNaN(n)) {
        return { min: n, max: n, greedy };
      }
    } else if (parts.length === 2) {
      const minStr = parts[0].trim();
      const maxStr = parts[1].trim();
      const min = minStr ? parseInt(minStr, 10) : 0;
      const max = maxStr ? parseInt(maxStr, 10) : Infinity;
      if (!isNaN(min) && !isNaN(max)) {
        return { min, max, greedy };
      }
    }
  }
  
  return undefined;
}

function applyQuantifier(
  node: ASTNode,
  quantifierToken: Token
): ASTNode {
  const quantifier = parseQuantifier(quantifierToken.value);
  if (quantifier) {
    node.quantifier = quantifier;
    node.end = quantifierToken.position + quantifierToken.length;
  }
  return node;
}

function parseAtom(state: ParserState): ParserResult {
  const token = current(state);
  
  if (!token) {
    return { error: createParseError('Unexpected end of input', state.position, 'atom') };
  }
  
  switch (token.type) {
    case 'literal': {
      advance(state);
      return {
        ast: createASTNode('literal', token.position, token.position + token.length, {
          value: token.value,
        }),
      };
    }
    
    case 'escape':
    case 'digit':
    case 'whitespace':
    case 'word': {
      advance(state);
      return {
        ast: createASTNode('escape', token.position, token.position + token.length, {
          value: token.value,
        }),
      };
    }
    
    case 'word_boundary': {
      advance(state);
      return {
        ast: createASTNode('anchor', token.position, token.position + token.length, {
          anchorType: 'wordBoundary',
        }),
      };
    }
    
    case 'non_word_boundary': {
      advance(state);
      return {
        ast: createASTNode('anchor', token.position, token.position + token.length, {
          anchorType: 'nonWordBoundary',
        }),
      };
    }
    
    case 'backreference': {
      advance(state);
      return {
        ast: createASTNode('backreference', token.position, token.position + token.length, {
          value: token.value,
        }),
      };
    }
    
    case 'any': {
      advance(state);
      return {
        ast: createASTNode('any', token.position, token.position + token.length),
      };
    }
    
    case 'start': {
      advance(state);
      return {
        ast: createASTNode('anchor', token.position, token.position + token.length, {
          anchorType: 'start',
        }),
      };
    }
    
    case 'end': {
      advance(state);
      return {
        ast: createASTNode('anchor', token.position, token.position + token.length, {
          anchorType: 'end',
        }),
      };
    }
    
    case 'character_class': {
      advance(state);
      const negate = token.value.startsWith('[^');
      return {
        ast: createASTNode('character_class', token.position, token.position + token.length, {
          value: token.value,
          negate,
        }),
      };
    }
    
    case 'group_capture':
    case 'group_non_capture':
    case 'group_lookahead':
    case 'group_lookbehind':
    case 'group_name': {
      return parseGroup(state);
    }
    
    default:
      return {
        error: createParseError(
          `Unexpected token: ${token.type}`,
          token.position,
          'atom'
        ),
      };
  }
}

function parseGroup(state: ParserState): ParserResult {
  const startToken = current(state)!;
  const startPos = startToken.position;
  
  let groupType: ASTNode['groupType'] = 'capture';
  let groupName: string | undefined;
  
  if (startToken.type === 'group_capture') {
    groupType = 'capture';
  } else if (startToken.type === 'group_non_capture') {
    groupType = 'nonCapture';
  } else if (startToken.type === 'group_lookahead') {
    groupType = startToken.value === '(?=' ? 'lookahead' : 'negativeLookahead';
  } else if (startToken.type === 'group_lookbehind') {
    groupType = startToken.value === '(?<=' ? 'lookbehind' : 'negativeLookbehind';
  } else if (startToken.type === 'group_name') {
    groupType = 'capture';
    const match = startToken.value.match(/\(\?[<'"]?([^>'"]+)[>'"]?\)/);
    if (match) {
      groupName = match[1];
    }
  }
  
  advance(state);
  
  const alternativesResult = parseAlternatives(state);
  if (alternativesResult.error) {
    return alternativesResult;
  }
  
  const endToken = current(state);
  if (!endToken || endToken.type !== 'group_end') {
    return {
      error: createParseError(
        'Unterminated group',
        startPos,
        ')'
      ),
    };
  }
  
  const endPos = endToken.position + endToken.length;
  advance(state);
  
  return {
    ast: createASTNode('group', startPos, endPos, {
      children: alternativesResult.ast ? [alternativesResult.ast] : [],
      groupType,
      groupName,
    }),
  };
}

function parseQuantified(state: ParserState): ParserResult {
  const atomResult = parseAtom(state);
  if (atomResult.error) {
    return atomResult;
  }
  
  let node = atomResult.ast!;
  
  const nextToken = current(state);
  if (nextToken && nextToken.type === 'quantifier') {
    node = applyQuantifier(node, nextToken);
    advance(state);
  }
  
  return { ast: node };
}

function parseSequence(state: ParserState): ParserResult {
  const items: ASTNode[] = [];
  let startPos: number | undefined;
  let endPos = 0;
  
  while (!isAtEnd(state)) {
    const token = current(state)!;
    
    if (token.type === 'alternation' || token.type === 'group_end') {
      break;
    }
    
    const itemResult = parseQuantified(state);
    if (itemResult.error) {
      return itemResult;
    }
    
    const item = itemResult.ast!;
    if (startPos === undefined) {
      startPos = item.start;
    }
    endPos = item.end;
    items.push(item);
  }
  
  if (items.length === 0) {
    const pos = state.position < state.tokens.length
      ? state.tokens[state.position].position
      : (state.tokens.length > 0 ? state.tokens[state.tokens.length - 1].position + state.tokens[state.tokens.length - 1].length : 0);
    return {
      ast: createASTNode('empty', pos, pos),
    };
  }
  
  if (items.length === 1) {
    return { ast: items[0] };
  }
  
  return {
    ast: createASTNode('sequence', startPos!, endPos, {
      children: items,
    }),
  };
}

function parseAlternatives(state: ParserState): ParserResult {
  const alternatives: ASTNode[] = [];
  let startPos: number | undefined;
  let endPos = 0;
  
  const firstSeqResult = parseSequence(state);
  if (firstSeqResult.error) {
    return firstSeqResult;
  }
  
  const firstSeq = firstSeqResult.ast!;
  startPos = firstSeq.start;
  endPos = firstSeq.end;
  alternatives.push(firstSeq);
  
  while (!isAtEnd(state) && current(state)!.type === 'alternation') {
    advance(state);
    
    const seqResult = parseSequence(state);
    if (seqResult.error) {
      return seqResult;
    }
    
    const seq = seqResult.ast!;
    endPos = seq.end;
    alternatives.push(seq);
  }
  
  if (alternatives.length === 1) {
    return { ast: alternatives[0] };
  }
  
  return {
    ast: createASTNode('alternation', startPos!, endPos, {
      children: alternatives,
    }),
  };
}

export function parseTokens(tokens: Token[]): ParserResult {
  if (tokens.length === 0) {
    return {
      ast: createASTNode('root', 0, 0, {
        children: [createASTNode('empty', 0, 0)],
      }),
    };
  }
  
  const state: ParserState = {
    tokens,
    position: 0,
  };
  
  const result = parseAlternatives(state);
  if (result.error) {
    return result;
  }
  
  if (!isAtEnd(state)) {
    const token = current(state)!;
    return {
      error: createParseError(
        `Unexpected token: ${token.type}`,
        token.position
      ),
    };
  }
  
  const innerAst = result.ast!;
  return {
    ast: createASTNode('root', innerAst.start, innerAst.end, {
      children: [innerAst],
    }),
  };
}

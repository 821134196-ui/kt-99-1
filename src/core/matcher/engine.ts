import type { MatchItem, CaptureGroup, MatchResult, ReplaceResult, RiskResult } from './types';

function normalizeFlags(flags: string | string[]): string {
  if (Array.isArray(flags)) {
    return flags.join('');
  }
  return flags || '';
}

function createRegExp(pattern: string, flags: string): RegExp {
  return new RegExp(pattern, flags);
}

function extractCaptureGroups(
  match: RegExpExecArray,
  namedGroups: Record<string, string> | undefined
): CaptureGroup[] {
  const groups: CaptureGroup[] = [];

  for (let i = 1; i < match.length; i++) {
    const value = match[i] ?? '';
    const start = match.index + match[0].indexOf(value);
    const end = start + value.length;

    let name: string | undefined;
    if (namedGroups) {
      for (const [groupName, groupValue] of Object.entries(namedGroups)) {
        if (groupValue === value && !groups.some(g => g.name === groupName)) {
          name = groupName;
          break;
        }
      }
    }

    groups.push({
      index: i - 1,
      name,
      value,
      start: value ? start : match.index,
      end: value ? end : match.index,
    });
  }

  return groups;
}

export function matchPattern(
  pattern: string,
  flags: string | string[],
  testText: string
): MatchResult {
  try {
    const normalizedFlags = normalizeFlags(flags);
    const globalFlags = normalizedFlags.includes('g') ? normalizedFlags : normalizedFlags + 'g';
    const regex = createRegExp(pattern, globalFlags);

    const matches: MatchItem[] = [];
    let execResult: RegExpExecArray | null;
    let lastIndex = 0;
    const maxIterations = testText.length * 10 + 1000;
    let iteration = 0;

    while ((execResult = regex.exec(testText)) !== null) {
      iteration++;
      if (iteration > maxIterations) {
        return {
          success: false,
          matches: [],
          error: '检测到潜在的灾难性回溯风险，已中止匹配',
          matchCount: 0,
        };
      }

      const matchText = execResult[0];
      const start = execResult.index;
      const end = start + matchText.length;

      const groups = extractCaptureGroups(execResult, execResult.groups);

      matches.push({
        index: matches.length,
        match: matchText,
        groups,
        length: matchText.length,
        start,
        end,
      });

      if (matchText.length === 0) {
        regex.lastIndex = lastIndex + 1;
      }
      lastIndex = regex.lastIndex;

      if (!normalizedFlags.includes('g')) {
        break;
      }
    }

    return {
      success: true,
      matches,
      matchCount: matches.length,
    };
  } catch (error) {
    return {
      success: false,
      matches: [],
      error: error instanceof Error ? error.message : '未知的正则表达式错误',
      matchCount: 0,
    };
  }
}

export function replacePattern(
  pattern: string,
  flags: string | string[],
  testText: string,
  replacement: string
): ReplaceResult {
  try {
    const normalizedFlags = normalizeFlags(flags);
    const regex = createRegExp(pattern, normalizedFlags);

    let replaceCount = 0;
    const result = testText.replace(regex, () => {
      replaceCount++;
      return replacement;
    });

    return {
      success: true,
      result,
      replaceCount,
    };
  } catch (error) {
    return {
      success: false,
      result: testText,
      error: error instanceof Error ? error.message : '未知的正则表达式替换错误',
      replaceCount: 0,
    };
  }
}

export function detectRisk(pattern: string): RiskResult {
  const details: string[] = [];

  const nestedQuantifiers = /(\([^)]*[+*?]\)?[^)]*)[+*?]/;
  if (nestedQuantifiers.test(pattern)) {
    details.push('检测到嵌套量词，可能存在灾难性回溯风险');
  }

  const overlappingAlternation = /\([^)]*\|[^)]*[+*?]\)/;
  if (overlappingAlternation.test(pattern)) {
    details.push('检测到带量词的多选分支，可能存在性能问题');
  }

  const backreferenceWithQuantifier = /\\[1-9][+*?]/;
  if (backreferenceWithQuantifier.test(pattern)) {
    details.push('检测到带量词的反向引用，可能存在性能问题');
  }

  return {
    hasRisk: details.length > 0,
    details,
  };
}

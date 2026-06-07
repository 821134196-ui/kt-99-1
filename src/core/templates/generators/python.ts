import type { CodeGenerator } from '../types';

const escapeString = (s: string): string => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

const pyFlagsMap: Record<string, string> = {
  i: 're.IGNORECASE',
  m: 're.MULTILINE',
  s: 're.DOTALL',
  g: '',
};

export const pythonGenerator: CodeGenerator = {
  language: 'python',
  languageLabel: 'Python',
  generate: (pattern, flags, options) => {
    const testStr = options?.testString ?? 'test string';
    const replacement = options?.replacement ?? 'replacement';

    const pyFlags = flags
      .map((f) => pyFlagsMap[f])
      .filter(Boolean)
      .join(' | ');

    const lines: string[] = [];

    lines.push('import re');
    lines.push('');
    lines.push(`pattern = r'${escapeString(pattern)}'`);
    if (pyFlags) {
      lines.push(`regex = re.compile(pattern, ${pyFlags})`);
    } else {
      lines.push('regex = re.compile(pattern)');
    }
    lines.push('');
    lines.push(`test_string = '${escapeString(testStr)}'`);
    lines.push('');
    lines.push('# 匹配测试（完全匹配）');
    lines.push('match = regex.fullmatch(test_string)');
    lines.push('print("完全匹配:", match is not None)');
    lines.push('');
    lines.push('# 查找第一个匹配');
    lines.push('first_match = regex.search(test_string)');
    lines.push('print("第一个匹配:", first_match.group() if first_match else None)');
    lines.push('');
    lines.push('# 获取所有匹配');
    lines.push('all_matches = regex.findall(test_string)');
    lines.push('print("所有匹配:", all_matches)');
    lines.push('');
    lines.push('# 替换操作');
    lines.push(`replaced = regex.sub('${escapeString(replacement)}', test_string)`);
    lines.push('print("替换结果:", replaced)');

    return lines.join('\n');
  },
};

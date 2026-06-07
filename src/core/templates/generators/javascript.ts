import type { CodeGenerator } from '../types';

const escapeString = (s: string): string => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

export const javascriptGenerator: CodeGenerator = {
  language: 'javascript',
  languageLabel: 'JavaScript',
  generate: (pattern, flags, options) => {
    const flagStr = flags.join('');
    const testStr = options?.testString ?? 'test string';
    const replacement = options?.replacement ?? 'replacement';

    const lines: string[] = [];

    lines.push(`const regex = new RegExp('${escapeString(pattern)}', '${flagStr}');`);
    lines.push('');
    lines.push(`const testString = '${escapeString(testStr)}';`);
    lines.push('');
    lines.push('// 匹配测试');
    lines.push('const match = regex.test(testString);');
    lines.push('console.log("匹配结果:", match);');
    lines.push('');
    lines.push('// 获取所有匹配');
    lines.push('const matches = testString.match(regex);');
    lines.push('console.log("所有匹配:", matches);');
    lines.push('');
    lines.push('// 替换操作');
    lines.push(`const replaced = testString.replace(regex, '${escapeString(replacement)}');`);
    lines.push('console.log("替换结果:", replaced);');

    return lines.join('\n');
  },
};

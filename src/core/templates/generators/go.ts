import type { CodeGenerator } from '../types';

const escapeString = (s: string): string => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

export const goGenerator: CodeGenerator = {
  language: 'go',
  languageLabel: 'Go',
  generate: (pattern, flags, options) => {
    const testStr = options?.testString ?? 'test string';
    const replacement = options?.replacement ?? 'replacement';

    let goPattern = pattern;
    if (flags.includes('i')) {
      goPattern = '(?i)' + goPattern;
    }
    if (flags.includes('m')) {
      goPattern = '(?m)' + goPattern;
    }
    if (flags.includes('s')) {
      goPattern = '(?s)' + goPattern;
    }

    const lines: string[] = [];

    lines.push('package main');
    lines.push('');
    lines.push('import (');
    lines.push('    "fmt"');
    lines.push('    "regexp"');
    lines.push(')');
    lines.push('');
    lines.push('func main() {');
    lines.push(`    pattern := \`${goPattern}\``);
    lines.push('    regex := regexp.MustCompile(pattern)');
    lines.push('');
    lines.push(`    testString := "${escapeString(testStr)}"`);
    lines.push('');
    lines.push('    // 匹配测试');
    lines.push('    match := regex.MatchString(testString)');
    lines.push('    fmt.Println("匹配结果:", match)');
    lines.push('');
    lines.push('    // 获取所有匹配');
    lines.push('    allMatches := regex.FindAllString(testString, -1)');
    lines.push('    fmt.Println("所有匹配:", allMatches)');
    lines.push('');
    lines.push('    // 替换操作');
    lines.push(`    replaced := regex.ReplaceAllString(testString, "${escapeString(replacement)}")`);
    lines.push('    fmt.Println("替换结果:", replaced)');
    lines.push('}');

    return lines.join('\n');
  },
};
